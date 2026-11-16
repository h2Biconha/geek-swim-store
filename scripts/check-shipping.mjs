import './test-server-loader.mjs';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const temp=mkdtempSync(join(tmpdir(),'gs-correios-'));
process.env.GEEK_SWIM_SHIPPING_MODE='correios';
Object.assign(process.env,{DATABASE_URL:'',GEEK_SWIM_DATABASE_PATH:join(temp,'accounts.sqlite'),GEEK_SWIM_CATALOG_DATABASE_PATH:join(temp,'catalog.sqlite'),GEEK_SWIM_SITE_ORIGIN:'https://shop.example.invalid',CORREIOS_API_TOKEN:'',CORREIOS_USER:'',CORREIOS_API_PASSWORD:'',CORREIOS_POSTING_CARD:'',CORREIOS_CONTRACT:'',CORREIOS_REGIONAL:'',CORREIOS_ENVIRONMENT:'production',GEEK_SWIM_SHIPPING_PARCEL_RULES:''});
const {shippingParcel}=await import('../lib/server/shipping-parcel.ts');
const {correiosConfigured,quoteCorreios,correiosServices}=await import('../lib/server/correios-shipping.ts');
const tee={id:'gs-001',category:'camisetas',visual:'tee'},accessory={id:'gs-018',category:'acessorios',visual:'glasses'};
const slides={id:'gs-021',category:'acessorios',visual:'slides'},shorts={id:'gs-014',category:'bermudas-shorts',visual:'shorts'},bottle={id:'gs-bottle',category:'acessorios',visual:'bottle'};
const items=[{product:tee,quantity:1}];
assert.equal(correiosConfigured(),false);
let calls=0;await assert.rejects(()=>quoteCorreios(items,'01001000',async()=>{calls++;throw Error('Must not call');}),e=>e.status===503);assert.equal(calls,0);
assert.deepEqual(shippingParcel([{product:tee,quantity:3}]),{weightGrams:1000,lengthCm:36,widthCm:26,heightCm:5});
assert.throws(()=>shippingParcel([{product:tee,quantity:4}]),e=>e.status===409);
assert.deepEqual(shippingParcel([{product:accessory,quantity:1},{product:slides,quantity:1},{product:shorts,quantity:1}]),{weightGrams:1000,lengthCm:36,widthCm:26,heightCm:5});
assert.throws(()=>shippingParcel([{product:bottle,quantity:1}]),e=>e.status===409);
process.env.GEEK_SWIM_SHIPPING_PARCEL_RULES=JSON.stringify([{productIds:['gs-bottle'],maxItems:2,parcel:{weightGrams:500,lengthCm:20,widthCm:15,heightCm:10}}]);
assert.equal(shippingParcel([{product:bottle,quantity:2}]).weightGrams,500);
assert.throws(()=>shippingParcel([{product:tee,quantity:1},{product:bottle,quantity:1}]),e=>e.status===409);process.env.GEEK_SWIM_SHIPPING_PARCEL_RULES='';
const prices=[{coProduto:'03298',pcFinal:'20,19'},{coProduto:'03220',pcFinal:'13,42'}],deadlines=[{coProduto:'03298',prazoEntrega:10,entregaDomiciliar:'S'},{coProduto:'03220',prazoEntrega:6,entregaDomiciliar:'N'}];
const services=[{code:'03298',name:'PAC'},{code:'03220',name:'SEDEX'}];
assert.deepEqual(correiosServices(prices,deadlines,services).map(s=>s.priceCents),[2019,1342]);
assert.equal(correiosServices(prices,[deadlines[0],{coProduto:'03220',txErro:'unavailable'}],services).length,1);
for(const bad of [null,{},[{coProduto:'03298',pcFinal:'-1,00'}],[{coProduto:'03298',pcFinal:'0,00'}],[{coProduto:'03298',pcFinal:'999999,99'}]])assert.throws(()=>correiosServices(bad,deadlines,services));
process.env.CORREIOS_API_TOKEN='fixture-token';
const destinations=[];
const send=async(raw,options)=>{
  const url=new URL(raw);assert.equal(url.origin,'https://api.correios.com.br');assert.equal(options.method,'POST');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer fixture-token');
  const body=JSON.parse(options.body),rows=body.parametrosProduto||body.parametrosPrazo;assert.equal(rows.length,2);
  for(const row of rows){assert.equal(row.cepOrigem,'08150000');assert(!('cpf'in row));assert(!('name'in row));}
  destinations.push(rows[0].cepDestino);calls++;
  if(url.pathname==='/preco/v1/nacional'){for(const row of rows){assert.equal(row.psObjeto,'1000');assert.equal(row.comprimento,'36');assert.equal(row.largura,'26');assert.equal(row.altura,'5');}return Response.json(prices);}
  assert.equal(url.pathname,'/prazo/v1/nacional');return Response.json(deadlines);
};
const quote=await quoteCorreios([{product:tee,quantity:3}],'01001-000',send);
assert.equal(quote.provider,'correios');assert.equal(quote.quantity,3);assert.equal(quote.packagingFeeCents,0);assert.equal(quote.productionMinBusinessDays,5);assert.equal(quote.productionMaxBusinessDays,8);assert.equal(quote.services[1].homeDelivery,false);assert(!JSON.stringify(quote).includes('fixture-token'));
await quoteCorreios(items,'30110-000',send);assert(destinations.includes('01001000'));assert(destinations.includes('30110000'));
for(const cep of ['00000000','invalid','1234','01001-000?admin=1'])await assert.rejects(()=>quoteCorreios(items,cep,send),e=>e.status===400);
await assert.rejects(()=>quoteCorreios(items,'01001000',async()=>new Response('',{status:401})),e=>e.status===503);
await assert.rejects(()=>quoteCorreios(items,'01001000',async()=>{throw Error('private diagnostics');}),e=>e.status===503&&!e.message.includes('private'));
await assert.rejects(()=>quoteCorreios(items,'01001000',async()=>Response.json({unexpected:true})),e=>e.status===503);
Object.assign(process.env,{CORREIOS_API_TOKEN:'',CORREIOS_USER:'fixture-user',CORREIOS_API_PASSWORD:'fixture-api-password',CORREIOS_POSTING_CARD:'1234567890'});
let authCalls=0;
await quoteCorreios(items,'01001000',async(url,options)=>{
  if(url.endsWith('/token/v1/autentica/cartaopostagem')){authCalls++;assert.equal(options.headers.Authorization,'Basic '+Buffer.from('fixture-user:fixture-api-password').toString('base64'));assert.equal(JSON.parse(options.body).numero,'1234567890');return Response.json({token:'generated-fixture',expiraEm:new Date(Date.now()+3600000).toISOString()});}
  assert.equal(options.headers.Authorization,'Bearer generated-fixture');return Response.json(url.includes('/preco/')?prices:deadlines);
});assert.equal(authCalls,1);
Object.assign(process.env,{CORREIOS_API_TOKEN:'fixture-token',CORREIOS_USER:'',CORREIOS_API_PASSWORD:'',CORREIOS_POSTING_CARD:''});
const {NextRequest}=await import('next/server');const {POST}=await import('../app/api/shipping/quote/route.ts');
const request=(body,origin='https://shop.example.invalid')=>POST(new NextRequest('https://shop.example.invalid/api/shipping/quote',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));
assert.equal((await request({items:[]},'https://evil.invalid')).status,403);
assert.equal((await request({postalCode:'01001000',items:[{productId:'missing',quantity:1}]})).status,404);
assert.equal((await request({postalCode:'01001000',items:[{productId:'gs-001',quantity:4}]})).status,409);
const original=globalThis.fetch;
try{globalThis.fetch=send;const response=await request({postalCode:'01001000',items:[{productId:'gs-001',quantity:2}]});assert.equal(response.status,200);const result=await response.json();assert.equal(result.quote.quantity,2);assert.deepEqual(result.quote.services.map(s=>s.priceCents),[2019,1342]);assert.equal(response.headers.get('Cache-Control'),'no-store');}finally{globalThis.fetch=original;}
console.log('PASS: API oficial Correios, origem Hotprint, CEP variável, pacote até três itens incluindo óculos/chinelos/shorts e cestas mistas, PAC/SEDEX, ausência de taxa de embalagem, produção separada, autenticação/token, erros e proteção de dados. Nenhum serviço real, pedido ou pagamento acionado.');
