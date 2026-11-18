import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import sharp from "sharp";

const directory = mkdtempSync(join(tmpdir(), "geek-swim-admin-")), catalogFile = join(directory, "catalog.sqlite");
const base = "http://127.0.0.1:3041", email = "owner@example.invalid", password = "Admin-test-only-2026!";
const database = new DatabaseSync(catalogFile), salt = randomBytes(16).toString("hex");
database.exec("CREATE TABLE admin_accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at INTEGER NOT NULL)");
database.prepare("INSERT INTO admin_accounts VALUES(?,?,?,?)").run("test-admin", email, `${salt}:${scryptSync(password, salt, 64).toString("hex")}`, Date.now());
writeFileSync(join(directory,"pix.json"),JSON.stringify({enabled:true,key:"+5532999999999",name:"Titular de Teste",city:"Cidade"}));
database.close(); mkdirSync(join(directory, "uploads"));
let server, diagnostics = "";
async function start() {
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3041"], { windowsHide: true, env: { ...process.env, GEEK_SWIM_FREE_SHIPPING: process.env.ADMIN_TEST_FREE_SHIPPING === "true" ? "true" : "false", NEXT_BUILD_DIR: process.env.ADMIN_TEST_BUILD_DIR || process.env.NEXT_BUILD_DIR || ".next", GEEK_SWIM_PIX_CONFIG_PATH: join(directory,"pix.json"), GEEK_SWIM_CATALOG_DATABASE_PATH: catalogFile, GEEK_SWIM_DATABASE_PATH: join(directory, "accounts.sqlite"), GEEK_SWIM_UPLOADS_PATH: join(directory, "uploads"), GEEK_SWIM_SITE_ORIGIN: base }, stdio: ["ignore", "pipe", "pipe"] });
  server.stderr.on("data", data => { diagnostics += data; });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Servidor de teste não iniciou. ${diagnostics}`)), 20000);
    server.stdout.on("data", data => { if (data.toString().includes("Ready")) { clearTimeout(timer); resolve(); } });
    server.once("exit", code => { clearTimeout(timer); reject(new Error(`Servidor encerrou: ${code}. ${diagnostics}`)); });
  });
}
async function stop() { const current = server; server = undefined; if (current && current.exitCode === null && current.signalCode === null) await new Promise(resolve => { current.once("exit", resolve); current.kill(); }); }
async function request(path, { method = "GET", body, cookie, origin = base } = {}) {
  const response = await fetch(base + path, { method, headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { response, data: response.status===204?null:await response.json() };
}
async function upload(bytes, type, cookie) {
  const body = new FormData(); body.set("file", new Blob([bytes], { type }), "test-image");
  const response = await fetch(base + "/api/admin/uploads", { method: "POST", body, headers: { Origin: base, ...(cookie ? { Cookie: cookie } : {}) } });
  return { response, data: await response.json() };
}
try {
  await start();
  assert.equal((await request("/api/admin/products")).response.status, 401);
  assert.equal((await request("/api/admin/session")).data.admin, null);
  assert.equal((await request("/api/admin/session", { method: "POST", body: null })).response.status, 400);
  assert.equal((await request("/api/admin/session", { method: "POST", body: { email, password: "x".repeat(9000) } })).response.status, 413);
  const loginResponse = await fetch(base + "/admin");
  assert.equal(loginResponse.headers.get("x-content-type-options"),"nosniff", JSON.stringify({status:loginResponse.status,url:loginResponse.url,headers:Object.fromEntries(loginResponse.headers)}));
  assert.equal(loginResponse.headers.get("x-frame-options"),"DENY");
  assert.ok(loginResponse.headers.get("content-security-policy").includes("object-src 'none'"));
  assert.equal(loginResponse.headers.get("x-powered-by"),null);
  const loginPage = await loginResponse.text();
  for (const path of ["/.store/admin-access.txt","/.store/catalog.sqlite","/.env","/package.json","/lib/server/admin-auth.ts"]) {
    const hidden=await fetch(base+path); assert.equal(hidden.status,404,path+" deve permanecer privado");
  }
  const chunked = await fetch(base+"/api/auth/login",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:(async function*(){yield Buffer.from('{"email":"');yield Buffer.alloc(40000,97);yield Buffer.from('"}');})(),duplex:"half"});
  assert.equal(chunked.status,413,"Corpos sem Content-Length também devem ser limitados");
  assert.equal((await request("/api/auth/login",{method:"POST",body:null})).response.status,400);
  assert.equal((await fetch(base+"/api/auth/login",{method:"POST",headers:{Origin:base,"Content-Type":"text/plain"},body:"{}"})).status,415);
  assert.ok(loginPage.includes("Entrar no painel") && !loginPage.includes('class="admin-console"'));
  assert.ok(!loginPage.includes(password) && !loginPage.includes("password_hash"));
  assert.equal((await request("/api/admin/session", { method: "POST", body: { email, password }, origin: "https://other.invalid" })).response.status, 403);
  assert.equal((await request("/api/admin/session", { method: "POST", body: { email, password: "incorrect" } })).response.status, 401);
  const customer = { name: "Cliente de Teste", email, password: "Customer-only-password!", whatsapp: "11999999999", cpf: "52998224725", address: { cep: "01001000", street: "Praça da Sé", number: "1", neighborhood: "Sé", city: "São Paulo", state: "SP", complement: "" } };
  const registered = await request("/api/auth/register", { method: "POST", body: customer });
  assert.equal(registered.response.status, 201);
  const customerCookie = registered.response.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/admin/products", { cookie: customerCookie })).response.status, 401, "Um cliente com o mesmo e-mail não pode virar administrador.");
  const logged = await request("/api/admin/session", { method: "POST", body: { email, password } });
  assert.equal(logged.response.status, 200);
  const setCookie = logged.response.headers.get("set-cookie"); assert.match(setCookie, /HttpOnly/i); assert.match(setCookie, /SameSite=Strict/i);
  let cookie = setCookie.split(";")[0];
  const catalog = (await request("/api/admin/products", { cookie })).data.products;
  assert.equal(catalog.length, 16);
  // Public storefront requires a product photo. Upload a real fixture before publishing.
  const cover = await upload(await sharp({create:{width:24,height:32,channels:3,background:"#ff4d00"}}).png().toBuffer(), "image/png", cookie);
  assert.equal(cover.response.status, 201);
  const body = { ...catalog[0], name: "Produto de Teste Admin", slug: "produto-teste-admin", description: "Descrição completa para testar o catálogo administrável.", collectionSlug: "solar-mode", fit: "oversized", tone: "Laranja", featuredRank: 1, imageKind: "mockup", priceCents: 12990, stock: 5, sizes: ["P", "M"], images: [], status: "draft" };
  const created = await request("/api/admin/products", { method: "POST", cookie, body }); assert.equal(created.response.status, 201);
  let product = created.data.product;
  assert.equal(product.gallery.length,1);assert.equal(product.gallery[0].imageUrl,undefined);assert.equal(product.gallery[0].description,body.name,"Produto sem imagem não herda a galeria de outro item");
  assert.equal(product.collectionSlug,"solar-mode"); assert.equal(product.fit,"oversized"); assert.equal(product.tone,"Laranja"); assert.equal(product.featuredRank,1); assert.equal(product.imageKind,"mockup");
  assert.equal((await request(`/api/admin/products/${product.id}`,{method:"PATCH",cookie,body:{...body,version:product.version,featuredRank:0}})).response.status,400);
  let html = await (await fetch(base + "/produto/produto-teste-admin")).text();
  assert.ok(html.includes("Vamos encontrar"), "Rascunho não pode ser exibido como produto público.");
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie: customerCookie, body: { ...body, version: product.version } })).response.status, 401);
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, origin: "https://other.invalid", body: { ...body, version: product.version } })).response.status, 403);
  body.images = [cover.data.url];
  const published = await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, version: product.version, status: "published" } });
  assert.equal(published.response.status, 200); product = published.data.product;
  html=await(await fetch(base+"/produto/produto-teste-admin",{cache:"no-store"})).text();
  assert.ok(html.includes("Produto de Teste Admin")&&html.includes("129,90"),"A primeira consulta após publicação deve refletir o produto e preço atuais.");
  const publicCatalog=await(await fetch(base+"/api/catalog")).json();
  assert.equal(publicCatalog.products.find(item=>item.id===product.id).priceCents,12990);
  assert.equal(publicCatalog.products[0].id,product.id,"Destaque 1 deve aparecer primeiro");
  assert.ok(publicCatalog.products.every(item=>item.status===undefined&&item.version===undefined));
  const reserved = await request("/api/reservations", { method: "POST", cookie: customerCookie, body: { requestKey:"11111111-1111-4111-8111-111111111111",deliveryAddress:{cep:"36300-000",street:"Rua de Teste",number:"10",neighborhood:"Centro",city:"São João del-Rei",state:"MG",complement:""}, items: [{ productId: product.id, size: "P", quantity: 1, unitPriceCents: 1, giftNote: "removed feature" }] } });
  assert.equal(reserved.response.status, 201);
  const replay=await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{requestKey:"11111111-1111-4111-8111-111111111111",items:[]}});assert.equal(replay.data.reservation.id,reserved.data.reservation.id);
  product=(await request("/api/admin/products",{cookie})).data.products.find(p=>p.id===product.id);assert.equal(product.stock,4);
  assert.equal(reserved.data.reservation.deliveryAddress.street,"Rua de Teste");
  assert.equal((await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{deliveryAddress:{},items:[{productId:product.id,size:"P",quantity:1}]}})).response.status,400);
  const ref=reserved.data.reservation.id, automatic=process.env.ADMIN_TEST_FREE_SHIPPING === "true";
  assert.equal((await request("/api/payments/pix?reservationId="+ref)).response.status,401);
  assert.equal((await request("/api/payments/pix?reservationId="+ref,{cookie:customerCookie})).response.status,automatic?200:409);
  assert.equal((await request("/api/admin/pix-quotes",{method:"POST",cookie:customerCookie,body:{reservationId:ref,shippingCents:2000}})).response.status,401);
  const quote=await request("/api/admin/pix-quotes",{method:"POST",cookie,body:{reservationId:ref,shippingCents:2000,totalCents:1}});
  assert.equal(quote.response.status,automatic?409:201);if(!automatic)assert.equal(quote.data.quote.totalCents,14990);
  const charged=await request("/api/payments/pix?reservationId="+ref,{cookie:customerCookie});assert.equal(charged.response.status,200);assert.equal(charged.data.quote.totalCents,automatic?12990:14990);assert.ok(charged.data.payload.includes(automatic?"5406129.90":"5406149.90"));
  assert.equal((await request("/api/admin/pix-quotes",{method:"POST",cookie,body:{reservationId:ref,shippingCents:0}})).response.status,409);
  assert.equal((await request("/api/reservations",{cookie:customerCookie})).data.reservations[0].status,"request_prepared"); assert.equal(reserved.data.reservation.items[0].productId, product.id);
  assert.equal((await request("/api/reservations", { method: "POST", cookie: customerCookie, body: { items: [{productId:product.id,size:"P",quantity:3},{productId:product.id,size:"M",quantity:3}] } })).response.status,400,"Duplicar linhas não pode ultrapassar o estoque total.");
  assert.equal((await request("/api/reservations", { method: "POST", cookie: customerCookie, body: { items: [null] } })).response.status,400); assert.equal(reserved.data.reservation.items[0].unitPriceCents, 12990); assert.equal(reserved.data.reservation.items[0].giftNote, "");
  const extra=await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{items:[{productId:product.id,size:"P",quantity:1}]}});assert.equal(extra.response.status,201);
  const extraId=extra.data.reservation.id;assert.equal((await request("/api/reservations/"+extraId+"/cancel",{method:"POST",cookie:customerCookie})).response.status,200);
  assert.equal((await request("/api/reservations/"+extraId+"/cancel",{method:"POST",cookie:customerCookie})).response.status,409);
  product=(await request("/api/admin/products",{cookie})).data.products.find(p=>p.id===product.id);assert.equal(product.stock,4);
  const expiring=await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{items:[{productId:product.id,size:"P",quantity:1}]}});assert.equal(expiring.response.status,201);const expiringId=expiring.data.reservation.id;
  if(!automatic)assert.equal((await request("/api/admin/pix-quotes",{method:"POST",cookie,body:{reservationId:expiringId,shippingCents:0}})).response.status,201);
  const clockDb=new DatabaseSync(join(directory,"accounts.sqlite"));const expiredRecord=expiring.data.reservation;expiredRecord.expiresAt=new Date(Date.now()-1000).toISOString();clockDb.prepare("UPDATE reservations SET payload=?,created_at=? WHERE id=?").run(JSON.stringify(expiredRecord),Date.now()-31*60000,expiringId);clockDb.close();
  const releasedCatalog=await(await fetch(base+"/api/catalog")).json();assert.equal(releasedCatalog.products.find(p=>p.id===product.id).stock,4);
  assert.equal((await request("/api/payments/pix?reservationId="+expiringId,{cookie:customerCookie})).response.status,410);
  const late=await request("/api/admin/orders/"+expiringId,{method:"PATCH",cookie,body:{status:"paid",paymentVerified:true}});assert.equal(late.response.status,200,JSON.stringify(late.data));
  product=(await request("/api/admin/products",{cookie})).data.products.find(p=>p.id===product.id);assert.equal(product.stock,3);
  const raced=await Promise.all([1,2].map(()=>request("/api/reservations",{method:"POST",cookie:customerCookie,body:{items:[{productId:product.id,size:"P",quantity:2}]}})));assert.equal(raced.filter(result=>result.response.status===201).length,1,"Somente uma reserva concorrente pode consumir as últimas unidades");
  const winner=raced.find(result=>result.response.status===201);assert.equal((await request("/api/reservations/"+winner.data.reservation.id+"/cancel",{method:"POST",cookie:customerCookie})).response.status,200);
  product=(await request("/api/admin/products",{cookie})).data.products.find(p=>p.id===product.id);assert.equal(product.stock,3);
  const another=await request("/api/auth/register",{method:"POST",body:{...customer,email:"other@example.invalid",cpf:"11144477735"}});assert.equal(another.response.status,201);const anotherCookie=another.response.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/payments/pix?reservationId="+ref,{cookie:anotherCookie})).response.status,404);
  assert.equal((await request("/api/reservations/"+ref+"/cancel",{method:"POST",cookie:anotherCookie})).response.status,404);
  assert.equal((await request("/api/admin/orders/"+ref,{method:"PATCH",cookie:customerCookie,body:{status:"paid",paymentVerified:true}})).response.status,401);
  assert.equal((await request("/api/admin/orders/"+ref,{method:"PATCH",cookie,body:{status:"paid"}})).response.status,400);
  for(const status of ["paid","preparing","shipped","completed"]){
    if(status==="shipped"){
      const invalid=await request("/api/admin/orders/"+ref,{method:"PATCH",cookie,body:{status,trackingCode:"https://other.invalid"}});assert.equal(invalid.response.status,400);
    }
    const changed=await request("/api/admin/orders/"+ref,{method:"PATCH",cookie,body:{status,paymentVerified:true,...(status==="shipped"?{trackingCode:"aa123456789br"}:{})}});assert.equal(changed.response.status,200,JSON.stringify(changed.data));
    if(status==="shipped"){assert.equal(changed.data.order.tracking.code,"AA123456789BR");assert.equal(changed.data.order.tracking.carrier,"Correios");}
  }
  const settled=await request("/api/payments/pix?reservationId="+ref,{cookie:customerCookie});assert.equal(settled.data.state,"completed");assert.equal(settled.data.payload,undefined);
  assert.equal((await request("/api/admin/orders/"+ref,{method:"PATCH",cookie,body:{status:"paid",paymentVerified:true}})).response.status,409);
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, priceCents: -1, version: product.version } })).response.status, 400);
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, sizes: [], version: product.version } })).response.status, 400);
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, version: 1 } })).response.status, 409);
  assert.equal((await request("/api/admin/products", { method: "POST", cookie, body: { ...body, slug: product.slug } })).response.status, 409);
  assert.equal((await upload(Buffer.from("not an image"), "image/png", cookie)).response.status, 400);
  assert.equal((await upload(Buffer.from("<svg/>"), "image/svg+xml", cookie)).response.status, 400);
  const image = await sharp({ create: { width: 24, height: 32, channels: 3, background: "#ff4d00" } }).png().toBuffer();
  assert.equal((await upload(image, "image/png")).response.status, 401);
  const uploaded = await upload(image, "image/png", cookie); assert.equal(uploaded.response.status, 201);
  const media = await fetch(base + uploaded.data.url); assert.equal(media.status, 200); assert.equal(media.headers.get("content-type"), "image/webp"); assert.equal(media.headers.get("x-content-type-options"), "nosniff");
  const smallMeta = await sharp(Buffer.from(await media.arrayBuffer())).metadata();
  assert.equal(smallMeta.width, 24, "Não amplia artificialmente imagens pequenas");
  assert.equal(smallMeta.height, 32);
  const original = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#de369f" } }).png().toBuffer();
  const large = await upload(original, "image/png", cookie);
  assert.equal(large.response.status, 201);
  const retained = Buffer.from(await (await fetch(base + large.data.url)).arrayBuffer());
  const retainedMeta = await sharp(retained).metadata();
  assert.equal(retainedMeta.width, 2400, "Preserva resolução acima do limite antigo de 1800px");
  assert.equal(retainedMeta.height, 1800);
  assert.deepEqual(await sharp(retained).raw().toBuffer(), await sharp(original).raw().toBuffer(), "Conversão sem perda de pixels");
  // One product with named variations: photo links and exact choices survive checkout.
  const variantBody={...body,name:"Óculos com variações",slug:"oculos-variacoes-teste",category:"acessorios",visual:"glasses",fit:"accessory",selectionLabel:"Variação",sizes:["A1","A3","A5"],priceCents:9990,stock:null,status:"published",featuredRank:null,images:[uploaded.data.url],imageVariants:["A1"]};
  assert.equal((await request("/api/admin/products",{method:"POST",cookie,body:{...variantBody,imageVariants:["A2"]}})).response.status,400,"Rejeita foto vinculada a opção inexistente");
  assert.equal((await request("/api/admin/products",{method:"POST",cookie,body:{...variantBody,imageVariants:[]}})).response.status,400,"Rejeita mapeamento de fotos incompleto");
  const variantCreated=await request("/api/admin/products",{method:"POST",cookie,body:variantBody});assert.equal(variantCreated.response.status,201,JSON.stringify(variantCreated.data));
  let variant=variantCreated.data.product;assert.equal(variant.selectionLabel,"Variação");assert.equal(variant.gallery[0].variant,"A1");
  const variantEdited=await request(`/api/admin/products/${variant.id}`,{method:"PATCH",cookie,body:{...variantBody,version:variant.version,imageVariants:undefined}});assert.equal(variantEdited.response.status,200);variant=variantEdited.data.product;assert.equal(variant.gallery[0].variant,"A1","Edição comum mantém o vínculo da foto");
  const invalidVariant=await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{items:[{productId:variant.id,size:"A2",quantity:1}]}});assert.equal(invalidVariant.response.status,400);
  const variantOrder=await request("/api/reservations",{method:"POST",cookie:customerCookie,body:{items:[{productId:variant.id,size:"A1",quantity:1},{productId:variant.id,size:"A3",quantity:2,unitPriceCents:1}]}});assert.equal(variantOrder.response.status,201,JSON.stringify(variantOrder.data));
  assert.deepEqual(variantOrder.data.reservation.items.map(item=>[item.size,item.quantity,item.unitPriceCents]),[["A1",1,9990],["A3",2,9990]],"Preserva cada variação e usa o preço do servidor");
  assert.equal((await request("/api/reservations/"+variantOrder.data.reservation.id+"/cancel",{method:"POST",cookie:customerCookie})).response.status,200);
  assert.equal((await request(`/api/admin/products/${variant.id}`,{method:"DELETE",cookie,body:{version:variant.version}})).response.status,200);
  const shoeBody={...variantBody,name:'Chinelo com cor e numeração',slug:'chinelo-grupos-teste',visual:'slides',colorOptions:['Preto','Marrom','Bege','Verde-lima'],sizeOptions:['33/34','35/36','37/38','39/40','41/42','43/44'],imageVariants:['Preto'],priceCents:14990};
  const shoeCreated=await request('/api/admin/products',{method:'POST',cookie,body:shoeBody});assert.equal(shoeCreated.response.status,201,JSON.stringify(shoeCreated.data));const shoe=shoeCreated.data.product;assert.equal(shoe.sizes.length,24);assert.ok(shoe.sizes.includes('Verde-lima · 43/44'));assert.equal(shoe.gallery[0].variant,'Preto');
  const badShoe=await request('/api/reservations',{method:'POST',cookie:customerCookie,body:{items:[{productId:shoe.id,size:'Verde-lima · 45/46',quantity:1}]}});assert.equal(badShoe.response.status,400);
  const shoeOrder=await request('/api/reservations',{method:'POST',cookie:customerCookie,body:{items:[{productId:shoe.id,size:'Verde-lima · 43/44',quantity:1}]}});assert.equal(shoeOrder.response.status,201,JSON.stringify(shoeOrder.data));assert.equal(shoeOrder.data.reservation.items[0].size,'Verde-lima · 43/44');assert.equal(shoeOrder.data.reservation.items[0].unitPriceCents,14990);
  assert.equal((await request('/api/reservations/'+shoeOrder.data.reservation.id+'/cancel',{method:'POST',cookie:customerCookie})).response.status,200);
  assert.equal((await request('/api/admin/products/'+shoe.id,{method:'DELETE',cookie,body:{version:shoe.version}})).response.status,200);
  const updated = await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, status: "published", priceCents: 19990, stock: 0, version: product.version, images: [uploaded.data.url] } });
  assert.equal(updated.response.status, 200); product = updated.data.product;
  html = await (await fetch(base + "/produto/produto-teste-admin")).text(); assert.ok(html.includes("199,90") && html.includes("Indisponível") && html.includes(uploaded.data.url));
  assert.equal((await request("/api/reservations", { method: "POST", cookie: customerCookie, body: { items: [{ productId: product.id, size: "P", quantity: 1 }] } })).response.status, 400);
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "DELETE", cookie, body: { version: product.version } })).response.status, 200);
  assert.equal((await request("/api/admin/products", { cookie })).data.products.find(item => item.id === product.id).status, "archived");
  html = await (await fetch(base + "/produto/produto-teste-admin")).text(); assert.ok(html.includes("Vamos encontrar"));
  const archived = (await request("/api/admin/products", { cookie })).data.products.find(item => item.id === product.id);
  const recovered = await request(`/api/admin/products/${product.id}`, { method: "PATCH", cookie, body: { ...body, status: "published", version: archived.version } });
  assert.equal(recovered.response.status, 200);
  html=await(await fetch(base+"/produto/produto-teste-admin",{cache:"no-store"})).text();
  assert.ok(html.includes("Produto de Teste Admin")&&html.includes("129,90"),"A primeira consulta após recuperação deve refletir o produto e preço atuais.");
  assert.equal((await request(`/api/admin/products/${product.id}`, { method: "DELETE", cookie, body: { version: recovered.data.product.version } })).response.status, 200);
  // Metrics are aggregated privately; duplicate views and administrator traffic do not inflate them.
  assert.equal((await request("/api/admin/analytics")).response.status,401);
  const seen=await fetch(base+"/api/analytics/product-view",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({productId:catalog[0].id})});assert.equal(seen.status,204);
  const viewerCookie=seen.headers.get("set-cookie").split(";")[0];
  await request("/api/analytics/product-view",{method:"POST",cookie:viewerCookie,body:{productId:catalog[0].id}});
  await request("/api/analytics/product-view",{method:"POST",cookie,body:{productId:catalog[0].id}});
  const opted=await request("/api/analytics/preferences",{method:"POST",body:{disabled:true}});assert.equal(opted.response.status,200);const noMetricsCookie=opted.response.headers.get("set-cookie").split(";")[0];assert.equal((await request("/api/analytics/product-view",{method:"POST",cookie:noMetricsCookie,body:{productId:catalog[0].id}})).response.status,204);
  const metrics=(await request("/api/admin/analytics",{cookie})).data;assert.equal(metrics.totalViews,1);assert.equal(metrics.products[0].id,catalog[0].id);
  // Customer password changes verify the current password and revoke every previous session.
  assert.equal((await request("/api/account/password",{method:"PATCH",body:{currentPassword:customer.password,newPassword:"New-customer-password!"}})).response.status,401);
  assert.equal((await request("/api/account/password",{method:"PATCH",cookie:customerCookie,body:{currentPassword:"incorrect",newPassword:"New-customer-password!"}})).response.status,400);
  assert.equal((await request("/api/account/password",{method:"PATCH",cookie:customerCookie,body:{currentPassword:customer.password,newPassword:"New-customer-password!"}})).response.status,200);
  assert.equal((await request("/api/reservations",{cookie:customerCookie})).response.status,401);
  assert.equal((await request("/api/auth/login",{method:"POST",body:{email,password:customer.password}})).response.status,401);
  assert.equal((await request("/api/auth/login",{method:"POST",body:{email,password:"New-customer-password!"}})).response.status,200);
  const newPassword = "New-admin-test-password!";
  assert.equal((await request("/api/admin/session", { method: "PATCH", cookie, body: { currentPassword: password, newPassword } })).response.status, 200);
  assert.equal((await request("/api/admin/products", { cookie })).response.status, 401);
  assert.equal((await request("/api/admin/session", { method: "POST", body: { email, password } })).response.status, 401);
  const relogged = await request("/api/admin/session", { method: "POST", body: { email, password: newPassword } }); assert.equal(relogged.response.status, 200); cookie = relogged.response.headers.get("set-cookie").split(";")[0];
  await stop(); await start();
  const persisted = await request("/api/admin/products", { cookie }); assert.equal(persisted.response.status, 200); assert.equal(persisted.data.products.find(item => item.id === product.id).status, "archived");
  assert.equal((await request("/api/admin/session", { method: "DELETE", cookie })).response.status, 200);
  assert.equal((await request("/api/admin/products", { cookie })).response.status, 401);
  let blocked=false;
  for(let i=0;i<9;i++){
    const attempt=await fetch(base+"/api/admin/session",{method:"POST",headers:{Origin:base,"Content-Type":"application/json","X-Forwarded-For":"198.51.100."+i},body:JSON.stringify({email:"bad"+i+"@example.invalid",password:"bad"})});
    assert.ok([401,429].includes(attempt.status)); if(attempt.status===429)blocked=true;
  }
  assert.ok(blocked,"Trocar IP no cabeçalho não pode contornar o limite de tentativas");
  console.log("PASS: senhas de cliente/admin, métricas privadas/opt-out, idempotência, reserva/cancelamento/expiração de estoque, pagamento tardio, estados do pedido e isolamento; admin separado do cliente, login/cookies/origem, cadastro, rascunho, publicação, preço, estoque, upload validado, fotos públicas, conflitos de edição, exclusão recuperável, troca de senha, logout e persistência após reinício. Banco e imagens temporários.");
} catch (error) { console.error(diagnostics); throw error; }
finally { await stop(); }
