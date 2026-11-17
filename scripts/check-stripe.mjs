import assert from "node:assert/strict";
import {registerHooks,createRequire} from "node:module";
import {readFileSync,existsSync,mkdtempSync} from "node:fs";
import {pathToFileURL,fileURLToPath} from "node:url";
import {resolve,join,dirname} from "node:path";
import {tmpdir} from "node:os";
import ts from "typescript";
import Stripe from "stripe";
const root=process.cwd(),require=createRequire(import.meta.url);
const nextPaths=new Map(["next/cache","next/navigation","next/server"].map(name=>[name,pathToFileURL(require.resolve(name)).href]));
registerHooks({
 resolve(specifier,context,next){
  if(specifier==="server-only")return {url:"data:text/javascript,export{}",shortCircuit:true};
  if(context.parentURL?.includes("/node_modules/"))return next(specifier,context);
  let path;
  if(specifier.startsWith("@/"))path=resolve(root,specifier.slice(2));
  else if(specifier.startsWith(".")&&context.parentURL?.startsWith("file:"))path=resolve(dirname(fileURLToPath(context.parentURL)),specifier);
  if(path){for(const suffix of ["",".ts",".tsx",".js"]){if(existsSync(path+suffix))return next(pathToFileURL(path+suffix).href,context);}}
  if(nextPaths.has(specifier))return next(nextPaths.get(specifier),context);
  return next(specifier,context);
 },
 load(url,context,next){
  if(url.startsWith("file:")&&/\.tsx?$/.test(url)&&!url.includes("/node_modules/"))return {format:"module",source:ts.transpileModule(readFileSync(fileURLToPath(url),"utf8"),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,shortCircuit:true};
  return next(url,context);
 }
});
const folder=mkdtempSync(join(tmpdir(),"geekswim-stripe-"));
Object.assign(process.env,{DATABASE_URL:"",GEEK_SWIM_DATABASE_PATH:join(folder,"accounts.sqlite"),GEEK_SWIM_CATALOG_DATABASE_PATH:join(folder,"catalog.sqlite"),STRIPE_MODE:"test",NEXT_PUBLIC_CHECKOUT_MODE:"reservation",STRIPE_PAYMENTS_ENABLED:"false"});
const {withStoreRequest,StoreDatabase}=await import("../lib/server/store-database.ts");
const {stripeDatabase,recordStripePayment,validateStripePayment,createStripeCheckout,closeStripeBeforeRelease,reconcileStripePayment}=await import("../lib/server/stripe-payments.ts");
let transactionDepth=0;
const execute=StoreDatabase.prototype.exec;
StoreDatabase.prototype.exec=async function(sql){const result=await execute.call(this,sql);if(/^BEGIN/i.test(sql))transactionDepth++;if(/^(COMMIT|ROLLBACK)$/i.test(sql))transactionDepth--;return result;};
await withStoreRequest(async()=>{
 const db=await stripeDatabase();
 await db.prepare("INSERT INTO customers VALUES(?,?,?,?,?,?)").run("customer-test","test@example.invalid","test-cpf","unused","{}",Date.now());
 const order={id:"GS-1234ABCD",createdAt:new Date().toISOString(),status:"request_prepared",items:[{productId:"test",name:"Teste",size:"M",quantity:1,unitPriceCents:10990}],intent:"Para Mim",expiresAt:new Date(Date.now()+1800000).toISOString()};
 await db.prepare("INSERT INTO reservations VALUES(?,?,?,?)").run(order.id,"customer-test",JSON.stringify(order),Date.now());
 await db.prepare("INSERT INTO stripe_sessions VALUES(?,?,?,?,?,?)").run(order.id,"customer-test","cs_test_fixture",11990,"brl",Date.now());
 const session={id:"cs_test_fixture",client_reference_id:order.id,metadata:{reservationId:order.id,customerId:"customer-test"},mode:"payment",currency:"brl",amount_total:11990,livemode:false,payment_status:"paid"};
 const expected={reservationId:order.id,customerId:"customer-test",sessionId:session.id,totalCents:11990};
 for(const change of [{amount_total:1},{currency:"usd"},{client_reference_id:"GS-00000000"},{metadata:{reservationId:order.id,customerId:"other"}},{livemode:true},{mode:"subscription"}]){
  assert.throws(()=>validateStripePayment({...session,...change},expected));
  await assert.rejects(()=>recordStripePayment({...session,...change},"evt_invalid"));
 }
 await recordStripePayment({...session,payment_status:"unpaid"},"evt_unpaid");
 assert.equal(JSON.parse(String((await db.prepare("SELECT payload FROM reservations WHERE id=?").get(order.id)).payload)).status,"request_prepared");
 assert.equal((await db.prepare("SELECT * FROM stripe_events").all()).length,0);
 await recordStripePayment(session,"evt_paid");
 await recordStripePayment(session,"evt_paid");
 await recordStripePayment(session,"evt_paid_second");
 const saved=JSON.parse(String((await db.prepare("SELECT payload FROM reservations WHERE id=?").get(order.id)).payload));
 assert.equal(saved.status,"paid");assert(saved.paidAt);
 assert.equal((await db.prepare("SELECT * FROM order_audit WHERE order_id=?").all(order.id)).length,1);
 assert.equal((await db.prepare("SELECT * FROM automation_outbox WHERE event_type='order.paid'").all()).length,1);
 assert.equal((await db.prepare("SELECT * FROM automation_outbox WHERE event_type='email.order_update'").all()).length,1);
 assert.equal((await db.prepare("SELECT * FROM stripe_events").all()).length,2);
 await assert.rejects(()=>createStripeCheckout(order.id,"customer-test"),e=>e.status===503);
 const payable={...order,id:"GS-8765DCBA",deliveryAddress:{cep:"01001000",street:"Praça da Sé",number:"1",neighborhood:"Sé",city:"São Paulo",state:"SP"}};
 await db.prepare("INSERT INTO reservations VALUES(?,?,?,?)").run(payable.id,"customer-test",JSON.stringify(payable),Date.now());
 await db.exec("CREATE TABLE IF NOT EXISTS pix_quotes(reservation_id TEXT PRIMARY KEY,customer_id TEXT NOT NULL,payload TEXT NOT NULL,admin_id TEXT NOT NULL,created_at INTEGER NOT NULL)");
 const quote={reservationId:payable.id,subtotalCents:10990,shippingCents:1000,totalCents:11990,createdAt:Date.now()};
 await db.prepare("INSERT INTO pix_quotes VALUES(?,?,?,?,?)").run(payable.id,"customer-test",JSON.stringify(quote),"admin-fixture",Date.now());
 Object.assign(process.env,{NEXT_PUBLIC_CHECKOUT_MODE:"stripe",STRIPE_PAYMENTS_ENABLED:"true",STRIPE_SECRET_KEY:"sk_test_fixture",STRIPE_WEBHOOK_SECRET:"whsec_fixture",GEEK_SWIM_SITE_ORIGIN:"https://shop.example.invalid"});
 let creates=0,created;
 const mock={checkout:{sessions:{create:async(params,options)=>{
  assert.equal(transactionDepth,0,"Stripe não deve executar com transação aberta.");
  creates++;assert.equal(params.line_items[0].price_data.unit_amount,11990);assert.equal(options.idempotencyKey,"geekswim-checkout-"+payable.id);
  created={...session,id:"cs_test_checkout",client_reference_id:payable.id,metadata:params.metadata,status:"open",payment_status:"unpaid",expires_at:params.expires_at,url:"https://checkout.stripe.com/c/pay/test-fixture"};return created;
 },retrieve:async()=>{assert.equal(transactionDepth,0);return created;}}}};
 await assert.rejects(()=>createStripeCheckout(payable.id,"other",mock),e=>e.status===404);
 assert.equal((await createStripeCheckout(payable.id,"customer-test",mock)).url,created.url);
 await createStripeCheckout(payable.id,"customer-test",mock);assert.equal(creates,1);
 assert.equal(Date.parse(JSON.parse(String((await db.prepare("SELECT payload FROM reservations WHERE id=?").get(payable.id)).payload)).expiresAt),created.expires_at*1000);
 let expires=0;
 const closing={checkout:{sessions:{retrieve:async()=>{assert.equal(transactionDepth,0);return created;},expire:async()=>{assert.equal(transactionDepth,0);expires++;}}}};
 assert.equal(await closeStripeBeforeRelease(payable.id,closing),"session:"+created.id);assert.equal(expires,1);
 created={...created,status:"complete",payment_status:"paid"};
 await assert.rejects(()=>closeStripeBeforeRelease(payable.id,closing),e=>e.status===409);
 const interrupted={...payable,id:"GS-1111ABCD"};
 await db.prepare("INSERT INTO reservations VALUES(?,?,?,?)").run(interrupted.id,"customer-test",JSON.stringify(interrupted),Date.now());
 await db.prepare("INSERT INTO pix_quotes VALUES(?,?,?,?,?)").run(interrupted.id,"customer-test",JSON.stringify({...quote,reservationId:interrupted.id}),"admin-fixture",Date.now());
 let failures=0;
 const resumed={checkout:{sessions:{create:async(params)=>{assert.equal(transactionDepth,0);if(failures++===0)throw Error("Simulated timeout");return {...session,id:"cs_recovered",client_reference_id:interrupted.id,metadata:params.metadata,status:"open",payment_status:"unpaid",expires_at:params.expires_at,url:"https://checkout.stripe.com/c/pay/recovered"};}}}};
 await assert.rejects(()=>createStripeCheckout(interrupted.id,"customer-test",resumed));
 assert(await db.prepare("SELECT payload FROM stripe_checkout_intents WHERE reservation_id=?").get(interrupted.id));
 assert.equal((await createStripeCheckout(interrupted.id,"customer-test",resumed)).url,"https://checkout.stripe.com/c/pay/recovered");
 assert.equal(transactionDepth,0);
 const syncOrder={...payable,id:"GS-2222ABCD"};
 await db.prepare("INSERT INTO reservations VALUES(?,?,?,?)").run(syncOrder.id,"customer-test",JSON.stringify(syncOrder),Date.now());
 await db.prepare("INSERT INTO stripe_sessions VALUES(?,?,?,?,?,?)").run(syncOrder.id,"customer-test","cs_sync",11990,"brl",Date.now());
 let syncCalls=0,syncSession={...session,id:"cs_sync",client_reference_id:syncOrder.id,metadata:{reservationId:syncOrder.id,customerId:"customer-test"},payment_status:"unpaid"};
 const syncClient={checkout:{sessions:{retrieve:async(id)=>{assert.equal(transactionDepth,0);assert.equal(id,"cs_sync");syncCalls++;return syncSession;}}}};
 await assert.rejects(()=>reconcileStripePayment(syncOrder.id,"other-customer",syncClient),e=>e.status===404);assert.equal(syncCalls,0);
 assert.equal((await reconcileStripePayment(syncOrder.id,"customer-test",syncClient)).order.status,"request_prepared");
 syncSession={...syncSession,amount_total:1,payment_status:"paid"};await assert.rejects(()=>reconcileStripePayment(syncOrder.id,"customer-test",syncClient),e=>e.status===409);
 syncSession={...syncSession,amount_total:11990};const synced=await reconcileStripePayment(syncOrder.id,"customer-test",syncClient);assert.equal(synced.order.status,"paid");assert.equal(synced.checked,true);
 await reconcileStripePayment(syncOrder.id,"customer-test",syncClient);await recordStripePayment(syncSession,"evt_sync_webhook");
 assert.equal(Number((await db.prepare("SELECT COUNT(*) AS count FROM order_audit WHERE order_id=?").get(syncOrder.id)).count),1);
 assert.equal(Number((await db.prepare("SELECT COUNT(*) AS count FROM automation_outbox WHERE id=?").get("stripe-paid-cs_sync")).count),1);
 process.env.STRIPE_PAYMENTS_ENABLED="false";process.env.NEXT_PUBLIC_CHECKOUT_MODE="reservation";
});
const stripe=new Stripe("sk_test_not_a_real_key"),payload=JSON.stringify({id:"evt_fixture",object:"event",type:"test"});
const header=stripe.webhooks.generateTestHeaderString({payload,secret:"whsec_local_test"});
assert.equal(stripe.webhooks.constructEvent(payload,header,"whsec_local_test").id,"evt_fixture");
assert.throws(()=>stripe.webhooks.constructEvent(payload+" ",header,"whsec_local_test"));
assert.throws(()=>stripe.webhooks.constructEvent(payload,header,"whsec_wrong"));
console.log("PASS: divergências de valor/moeda/cliente/modo rejeitadas; não pago preservado; confirmação atômica e idempotente; evento/outbox sem duplicação; assinatura verificada; cobrança desativada sem configuração. Sem cobrança real.");
if(process.env.STRIPE_TEST_BUILD_DIR){
 const {spawn}=await import("node:child_process");
 const base="http://127.0.0.1:3047",secret="whsec_local_http_fixture";
 let diagnostics="";
 const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","3047"],{windowsHide:true,env:{...process.env,NEXT_BUILD_DIR:process.env.STRIPE_TEST_BUILD_DIR,GEEK_SWIM_SITE_ORIGIN:base,STRIPE_SECRET_KEY:"sk_test_local_not_real",STRIPE_WEBHOOK_SECRET:secret,STRIPE_PAYMENTS_ENABLED:"false"},stdio:["ignore","pipe","pipe"]});
 server.stderr.on("data",data=>diagnostics+=data);
 try{
  await new Promise((done,fail)=>{const timer=setTimeout(()=>fail(Error("Servidor de teste não iniciou.")),30000);server.stdout.on("data",data=>{if(data.toString().includes("Ready")){clearTimeout(timer);done();}});server.once("exit",()=>{clearTimeout(timer);fail(Error(diagnostics));});});
  const post=(path,body,headers={})=>fetch(base+path,{method:"POST",headers:{Origin:base,"Content-Type":"application/json",...headers},body:JSON.stringify(body)});
  assert.equal((await fetch(base+"/api/payments/stripe")).status,405);
  assert.equal((await post("/api/payments/stripe",{reservationId:"GS-1234ABCD"})).status,401);
  assert.equal((await post("/api/payments/stripe",{},{Origin:"https://evil.invalid"})).status,403);
  assert.equal((await fetch(base+"/api/payments/status?reservationId=GS-1234ABCD")).status,401);
  assert.equal((await post("/api/payments/stripe/webhook",{})).status,400);
  assert.equal((await post("/api/payments/stripe/webhook",{},{"Stripe-Signature":"invalid"})).status,400);
  const event=JSON.stringify({id:"evt_http_fixture",object:"event",type:"unknown.test",data:{object:{}}});
  const signed=stripe.webhooks.generateTestHeaderString({payload:event,secret});
  assert.equal((await fetch(base+"/api/payments/stripe/webhook",{method:"POST",headers:{"Stripe-Signature":signed},body:event})).status,200);
  assert.equal((await fetch(base+"/api/payments/stripe/webhook",{method:"POST",headers:{"Stripe-Signature":signed},body:event+" "})).status,400);
  const customer={name:"Cliente Stripe Teste",email:"stripe-http@example.invalid",password:"Test-password-only-2026!",whatsapp:"11999999999",cpf:"52998224725",address:{cep:"01001000",street:"Praça da Sé",number:"1",neighborhood:"Sé",city:"São Paulo",state:"SP",complement:""}};
  const registration=await post("/api/auth/register",customer);assert.equal(registration.status,201);
  const cookie=registration.headers.get("set-cookie").split(";")[0];
  assert.equal((await post("/api/payments/stripe",{reservationId:"GS-1234ABCD"},{Cookie:cookie})).status,503);
  assert.equal((await fetch(base+"/api/payments/status?reservationId=GS-1234ABCD",{headers:{Cookie:cookie}})).status,404);
  console.log("PASS HTTP: autenticação, origem, propriedade do pedido, assinatura bruta, webhook adulterado, evento ignorado e cobrança desativada.");
 }finally{if(server.exitCode===null&&server.signalCode===null)await new Promise(done=>{server.once("exit",done);server.kill();});}
}
