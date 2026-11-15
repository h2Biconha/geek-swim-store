import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
const base="http://127.0.0.1:3012";
const databasePath=join(mkdtempSync(join(tmpdir(),"geek-swim-auth-")),"accounts.sqlite");
let server;
async function start(){
  server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","3012"],{
    cwd:process.cwd(),windowsHide:true,
    env:{...process.env,NEXT_BUILD_DIR:process.env.AUTH_TEST_BUILD_DIR||process.env.NEXT_BUILD_DIR||".next",GEEK_SWIM_CATALOG_DATABASE_PATH:databasePath+".catalog",GEEK_SWIM_DATABASE_PATH:databasePath,GEEK_SWIM_SITE_ORIGIN:base},
    stdio:["ignore","pipe","pipe"],
  });
  await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error("Servidor de teste não iniciou.")),20000);
    server.stdout.on("data",data=>{if(data.toString().includes("Ready")){clearTimeout(timeout);resolve();}});
    server.on("exit",code=>{clearTimeout(timeout);reject(new Error("Servidor encerrou: "+code));});
  });
}
async function stop(){const child=server;server=undefined;if(!child||child.exitCode!==null||child.signalCode!==null)return;await new Promise(resolve=>{child.once("exit",resolve);child.kill();});}
async function request(path,{method="GET",body,cookie,origin=base}={}){
  const response=await fetch(base+path,{method,headers:{...(body?{"Content-Type":"application/json"}:{}),...(cookie?{cookie}:{}),origin},body:body?JSON.stringify(body):undefined});
  const data=await response.json();return {response,data};
}
const profile={name:"Cliente de Teste",email:"auth-test@example.invalid",whatsapp:"11999999999",cpf:"529.982.247-25",address:{cep:"01001-000",street:"Praça da Sé",number:"0",complement:"Teste",neighborhood:"Sé",city:"São Paulo",state:"SP"}};
const password="Somente-para-teste-2026!";
try{
  await start();
  assert.equal((await request("/api/reservations",{method:"POST",body:{items:[]}})).response.status,401);
  assert.equal((await request("/api/account/collection",{method:"PATCH",body:{productIds:["gs-001"]}})).response.status,401);
  assert.equal((await request("/api/auth/register",{method:"POST",origin:"https://other.invalid",body:{...profile,password}})).response.status,403);
  assert.equal((await request("/api/auth/register",{method:"POST",body:{...profile,cpf:"11111111111",password}})).response.status,400);
  const created=await request("/api/auth/register",{method:"POST",body:{...profile,password}});
  assert.equal(created.response.status,201);
  assert.equal(created.data.profile.name,profile.name);
  assert.ok(!JSON.stringify(created.data).includes(password));
  const sessionHeader=created.response.headers.get("set-cookie");
  assert.ok(sessionHeader.includes("HttpOnly"));assert.ok(sessionHeader.includes("SameSite=lax"));
  const cookie=sessionHeader.split(";")[0];
  const who=await request("/api/auth/session",{cookie});
  assert.equal(who.data.profile.email,profile.email);
  assert.equal((await request("/api/auth/register",{method:"POST",body:{...profile,password}})).response.status,409);
  const reservation=await request("/api/reservations",{method:"POST",cookie,body:{intent:"Para Presente",items:[{productId:"gs-001",name:"Untrusted name",size:"M",quantity:1,giftNote:"Teste da reserva."}]}});
  assert.equal(reservation.response.status,201);
  assert.equal(reservation.data.reservation.items[0].giftNote,"","Dedicatórias não devem ser aceitas em novas reservas.");
  assert.equal(reservation.data.reservation.items[0].name,"Camiseta Heavy Oversized Boxy");
  assert.equal((await request("/api/reservations",{cookie})).data.reservations.length,1);
  assert.deepEqual((await request("/api/auth/session",{cookie})).data.profile.ownedProductIds||[],[],"Uma reserva não deve atribuir posse.");
  assert.equal((await request("/api/account/collection",{method:"PATCH",cookie,origin:"https://other.invalid",body:{productIds:["gs-001"]}})).response.status,403);
  assert.equal((await request("/api/account/collection",{method:"PATCH",cookie,body:{productIds:["produto-inexistente"]}})).response.status,400);
  const album=await request("/api/account/collection",{method:"PATCH",cookie,body:{productIds:["gs-001","gs-001","gs-016"]}});
  assert.equal(album.response.status,200);assert.deepEqual(album.data.profile.ownedProductIds,["gs-001","gs-016"]);
  const edited=await request("/api/account",{method:"PATCH",cookie,body:{...profile,name:"Cliente Perfil Atualizado",ownedProductIds:["gs-018"]}});
  assert.equal(edited.response.status,200);assert.deepEqual(edited.data.profile.ownedProductIds,["gs-001","gs-016"],"Editar dados não deve apagar ou alterar o acervo.");
  assert.equal((await request("/api/reservations",{method:"POST",cookie,body:{items:[{productId:"gs-001",size:"INVALID",quantity:1}]}})).response.status,400);
  await request("/api/auth/logout",{method:"POST",cookie,body:{}});
  assert.equal((await request("/api/auth/session",{cookie})).data.profile,null);
  assert.equal((await request("/api/reservations",{cookie})).response.status,401);
  await stop();await start();
  assert.equal((await request("/api/auth/login",{method:"POST",body:{email:profile.email,password:"incorrect"}})).response.status,401);
  const login=await request("/api/auth/login",{method:"POST",body:{email:profile.email,password}});
  assert.equal(login.response.status,200);
  const recoveredCookie=login.response.headers.get("set-cookie").split(";")[0];
  assert.equal(login.data.profile.address.city,"São Paulo");
  assert.deepEqual(login.data.profile.ownedProductIds,["gs-001","gs-016"],"Acervo deve sobreviver a logout e reinício.");
  assert.equal((await request("/api/reservations",{cookie:recoveredCookie})).data.reservations.length,1);
  const other=await request("/api/auth/register",{method:"POST",body:{...profile,email:"other-test@example.invalid",cpf:"111.444.777-35",password}});
  assert.equal(other.response.status,201);
  const otherCookie=other.response.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/reservations",{cookie:otherCookie})).data.reservations.length,0);
  assert.deepEqual(other.data.profile.ownedProductIds||[],[],"Acervo deve ser isolado por cliente.");
  await request("/api/account/collection",{method:"PATCH",cookie:otherCookie,body:{productIds:["gs-018"],id:login.data.profile.id}});
  assert.deepEqual((await request("/api/auth/session",{cookie:recoveredCookie})).data.profile.ownedProductIds,["gs-001","gs-016"],"ID enviado pelo cliente não pode alterar outro acervo.");
  const removed=await request("/api/account/collection",{method:"PATCH",cookie:recoveredCookie,body:{productIds:[]}});assert.deepEqual(removed.data.profile.ownedProductIds,[]);
  await stop();
  const database=new DatabaseSync(resolve(databasePath));
  const row=database.prepare("SELECT password_hash FROM customers LIMIT 1").get();
  assert.ok(row.password_hash!==password&&row.password_hash.includes(":"));
  database.close();
  console.log("PASS: cadastro, duplicidade, login, cookie HTTP-only, logout, origem, isolamento e persistência de perfil/reservas/acervo; reservas não atribuem posse e edição de perfil preserva o álbum.");
}finally{await stop();}
