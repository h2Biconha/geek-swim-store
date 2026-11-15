import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync,writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import jsQR from "jsqr";
import { crc16,staticPhonePix } from "../lib/pix.ts";

assert.equal(crc16("123456789"),"29B1","CRC-16 CCITT-FALSE known vector");
assert.throws(()=>staticPhonePix("32999673451","Teste","Cidade"));
const folder=mkdtempSync(join(tmpdir(),"gs-pix-")),config=join(folder,"pix.json");
writeFileSync(config,JSON.stringify({enabled:true,key:"+5532999999999",name:"Titular de Teste",city:"São João del-Rei"}));
const base="http://127.0.0.1:3044";
let diagnostics="";
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","3044"],{windowsHide:true,env:{...process.env,NEXT_BUILD_DIR:process.env.PIX_TEST_BUILD_DIR||process.env.NEXT_BUILD_DIR||".next",GEEK_SWIM_DATABASE_PATH:join(folder,"accounts.sqlite"),GEEK_SWIM_CATALOG_DATABASE_PATH:join(folder,"catalog.sqlite"),GEEK_SWIM_PIX_CONFIG_PATH:config},stdio:["ignore","pipe","pipe"]});
server.stderr.on("data",data=>diagnostics+=data);
try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error("Servidor não iniciou. "+diagnostics)),20000);server.stdout.on("data",data=>{if(data.toString().includes("Ready")){clearTimeout(timer);resolve();}});server.once("exit",()=>{clearTimeout(timer);reject(new Error(diagnostics));});});
  const response=await fetch(base+"/api/payments/pix"),data=await response.json();
  assert.equal(response.status,200);assert.equal(response.headers.get("cache-control"),"no-store");
  const image=Buffer.from(data.qrCode.split(",")[1],"base64"),{data:rgba,info}=await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const decoded=jsQR(new Uint8ClampedArray(rgba),info.width,info.height);
  assert.equal(decoded?.data,data.payload,"QR decodifica exatamente o Copia e Cola");
  function fields(payload){const values={};for(let i=0;i<payload.length;){const id=payload.slice(i,i+2),size=Number(payload.slice(i+2,i+4));assert.ok(Number.isInteger(size)&&size>=0);values[id]=payload.slice(i+4,i+4+size);i+=4+size;assert.ok(i<=payload.length);}return values;}
  const parsed=fields(data.payload),account=fields(parsed["26"]);
  assert.equal(account["00"],"br.gov.bcb.pix");assert.equal(account["01"],"+5532999999999");assert.equal(parsed["53"],"986");assert.equal(parsed["58"],"BR");assert.equal(parsed["60"],"SAO JOAO DEL RE");assert.equal(parsed["54"],undefined);assert.equal(parsed["63"],crc16(data.payload.slice(0,-4)));
  assert.equal((await fetch(base+"/api/payments/pix",{method:"POST"})).status,405);
  writeFileSync(config,JSON.stringify({enabled:false}));assert.equal((await fetch(base+"/api/payments/pix")).status,503);
  console.log("PASS: CRC, estrutura BR Code, chave celular, normalização, ausência de valor fixo, QR decodificado, configuração privada e desativação. Sem transferência bancária.");
}finally{if(server.exitCode===null&&server.signalCode===null)await new Promise(resolve=>{server.once("exit",resolve);server.kill();});}
