import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash,randomBytes} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
const base="http://127.0.0.1:3025";
const databasePath=join(mkdtempSync(join(tmpdir(),"gs-social-")),"accounts.sqlite");
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","3025"],{windowsHide:true,env:{...process.env,NEXT_BUILD_DIR:process.env.SOCIAL_TEST_BUILD_DIR||process.env.NEXT_BUILD_DIR||".next",GEEK_SWIM_CATALOG_DATABASE_PATH:databasePath+".catalog",GEEK_SWIM_DATABASE_PATH:databasePath,AUTH_BASE_URL:base,GEEK_SWIM_SITE_ORIGIN:base,GOOGLE_CLIENT_ID:"unit-client",GOOGLE_CLIENT_SECRET:"not-a-real-secret",APPLE_CLIENT_ID:"",APPLE_PRIVATE_KEY:""},stdio:["ignore","pipe","pipe"]});
const hash=value=>createHash("sha256").update(value).digest("hex");
async function request(path,{method="GET",body,cookie,origin=base}={}){return fetch(base+path,{method,redirect:"manual",headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});}
try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("Servidor não iniciou.")),20000);server.stdout.on("data",data=>{if(data.toString().includes("Ready")){clearTimeout(timer);resolve();}});server.on("exit",code=>{clearTimeout(timer);reject(new Error("Servidor encerrou: "+code));});});
 const status=await(await request("/api/auth/oauth/status")).json();assert.equal(status.providers.google,true);assert.equal(status.providers.apple,false);assert.equal(status.pending,null);assert.ok(!JSON.stringify(status).includes("not-a-real-secret"));
 assert.equal((await request("/api/auth/oauth/unknown/start")).status,404);
 assert.equal((await request("/api/auth/oauth/google/start",{origin:"https://attacker.invalid"})).status,403);
 const start=await request("/api/auth/oauth/google/start?continuar=reserva");assert.equal(start.status,303);const authorization=new URL(start.headers.get("location"));assert.equal(authorization.origin,"https://accounts.google.com");assert.equal(authorization.searchParams.get("code_challenge_method"),"S256");assert.equal(authorization.searchParams.get("scope"),"openid email profile");const state=authorization.searchParams.get("state");const txCookie=start.headers.get("set-cookie").split(";")[0];assert.ok(start.headers.get("set-cookie").includes("HttpOnly"));
 const wrong=await request(`/api/auth/oauth/google/callback?state=${state}&error=access_denied`,{cookie:"gs_oauth_transaction=wrong"});assert.equal(wrong.status,303);assert.ok(wrong.headers.get("location").includes("oauth_error=failed"));
 const declined=await request(`/api/auth/oauth/google/callback?state=${state}&error=access_denied`,{cookie:txCookie});assert.ok(declined.headers.get("location").includes("continuar=reserva"));
 const replay=await request(`/api/auth/oauth/google/callback?state=${state}&error=access_denied`,{cookie:txCookie});assert.ok(!replay.headers.get("location").includes("continuar=reserva"));
 assert.equal((await request("/api/auth/oauth/complete",{method:"POST",body:{}})).status,401);
 // A verified-provider result is inserted only in this isolated test database.
 // No fake identity endpoint or production test bypass is used.
 const database=new DatabaseSync(databasePath);function pending(provider,email,subject){const token=randomBytes(32).toString("hex");database.prepare("INSERT INTO oauth_pending VALUES(?,?,?)").run(hash(token),JSON.stringify({provider,email,subject,name:"Cliente Social",resume:true}),Date.now()+900000);return `gs_oauth_pending=${token}`;}
 const pendingCookie=pending("google","social@example.invalid","unit-subject");const contact={name:"Cliente Social",email:"forged@example.invalid",cpf:"52998224725",whatsapp:"11999999999",address:{cep:"01001000",street:"Praça da Sé",number:"0",complement:"Teste",neighborhood:"Sé",city:"São Paulo",state:"SP"}};
 assert.equal((await request("/api/auth/oauth/complete",{method:"POST",cookie:pendingCookie,origin:"https://attacker.invalid",body:contact})).status,403);
 const created=await request("/api/auth/oauth/complete",{method:"POST",cookie:pendingCookie,body:contact});assert.equal(created.status,201);const profile=(await created.json()).profile;assert.equal(profile.email,"social@example.invalid");assert.ok(!JSON.stringify(profile).includes("password"));const session=created.headers.getSetCookie().find(value=>value.startsWith("geek_swim_session=")).split(";")[0];
 const connected=await(await request("/api/auth/oauth/status",{cookie:session})).json();assert.deepEqual(connected.connected,["google"]);assert.equal((await request("/api/auth/oauth/complete",{method:"POST",cookie:pendingCookie,body:contact})).status,401);
 const noPassword=await request("/api/auth/login",{method:"POST",body:{email:profile.email,password:"!social-only"}});assert.equal(noPassword.status,401);
 const duplicate=pending("apple","social@example.invalid","apple-subject");assert.equal((await request("/api/auth/oauth/complete",{method:"POST",cookie:duplicate,body:{...contact,cpf:"11144477735"}})).status,409);assert.equal(database.prepare("SELECT COUNT(*) AS count FROM customers").get().count,1);
 await request("/api/auth/oauth/cancel",{method:"POST",cookie:duplicate});assert.equal((await(await request("/api/auth/oauth/status",{cookie:duplicate})).json()).pending,null);database.close();
 console.log("PASS: state ligado ao navegador, uso único, PKCE Google, retorno à reserva, origem, cadastro social sem senha, e-mail confirmado imposto pelo servidor, identidade conectada e rejeição de fusão automática por e-mail. Sem chamadas reais aos provedores.");
}finally{if(server.exitCode===null&&server.signalCode===null)await new Promise(resolve=>{server.once("exit",resolve);server.kill();});}
