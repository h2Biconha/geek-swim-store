import './test-server-loader.mjs';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const temp=mkdtempSync(join(tmpdir(),'gs-fixed-shipping-'));
Object.assign(process.env,{DATABASE_URL:'',GEEK_SWIM_DATABASE_PATH:join(temp,'accounts.sqlite'),GEEK_SWIM_CATALOG_DATABASE_PATH:join(temp,'catalog.sqlite'),GEEK_SWIM_SHIPPING_MODE:'fixed',GEEK_SWIM_FREE_SHIPPING:'false',GEEK_SWIM_SHIPPING_PARCEL_RULES:'',GEEK_SWIM_SITE_ORIGIN:'https://shop.example.invalid',CORREIOS_API_TOKEN:'',CORREIOS_USER:'',CORREIOS_API_PASSWORD:'',CORREIOS_POSTING_CARD:''});
const table=JSON.parse(readFileSync('data/shipping-rates.json','utf8'));
const {quoteFixedShipping,prepareFixedOrderShipping}=await import('../lib/server/fixed-shipping.ts');
const {shippingBasketKey}=await import('../lib/shipping.ts');
assert.equal(Object.keys(table.rates).length,27);assert(table.samples.length>=27);
for(const sample of table.samples)for(const service of sample.services){const rate=table.rates[sample.state][service.name];assert(rate.priceCents>=service.priceCents);assert.equal(rate.priceCents%500,0);assert(rate.transitDays>=service.transitDays);}
const item={product:{id:'gs-014',category:'bermudas-shorts',visual:'shorts'},quantity:1};
const lookup=state=>async(url,options)=>{assert(String(url).startsWith('https://viacep.com.br/ws/'));assert.equal(options.redirect,'error');const cep=String(url).split('/')[4];return Response.json({uf:state,cep,localidade:'Cidade de referência'});};
for(const state of Object.keys(table.rates)){
  const quote=await quoteFixedShipping([item],'01001000',lookup(state));assert.equal(quote.provider,'fixed');assert.equal(quote.state,state);assert.equal(quote.tableVersion,table.version);assert.deepEqual(quote.services.map(s=>s.priceCents),[table.rates[state].PAC.priceCents,table.rates[state].SEDEX.priceCents]);assert.equal(quote.packagingFeeCents,0);
}
const selected=await prepareFixedOrderShipping([item],{cep:'01001000',state:'SP'},'PAC',table.version,2500,lookup('SP'));assert.equal(selected.priceCents,2500);
await assert.rejects(()=>prepareFixedOrderShipping([item],{cep:'01001000',state:'AM'},'PAC',table.version,2500,lookup('SP')),e=>e.status===400);
await assert.rejects(()=>prepareFixedOrderShipping([item],{cep:'01001000',state:'SP'},'PAC',table.version,1,lookup('SP')),e=>e.status===409);
await assert.rejects(()=>prepareFixedOrderShipping([item],{cep:'01001000',state:'SP'},'PAC','old-table',2500,lookup('SP')),e=>e.status===409);
await assert.rejects(()=>quoteFixedShipping([{...item,quantity:4}],'01001000',lookup('SP')),e=>e.status===409);
await assert.rejects(()=>quoteFixedShipping([item],'00000000',lookup('SP')),e=>e.status===400);
await assert.rejects(()=>quoteFixedShipping([item],'01001000',async()=>Response.json({erro:true})),e=>e.status===400);
await assert.rejects(()=>quoteFixedShipping([item],'01001000',async()=>{throw Error('network');}),e=>e.status===503);
assert.equal(shippingBasketKey([{productId:'b',quantity:1},{productId:'a',quantity:2}],'01001-000'),shippingBasketKey([{productId:'a',quantity:1},{productId:'b',quantity:1},{productId:'a',quantity:1}],'01001000'));
const {withStoreRequest}=await import('../lib/server/store-database.ts');
const {accountDatabase,saveReservation}=await import('../lib/server/accounts.ts');
const {catalogDatabase}=await import('../lib/server/catalog-db.ts');
const {releasePixQuote,autoReleaseCheckoutPayment}=await import('../lib/server/pix-quotes.ts');
await withStoreRequest(async()=>{
  const db=await accountDatabase(),catalog=await catalogDatabase();
  await db.prepare('INSERT INTO customers VALUES(?,?,?,?,?,?)').run('fixed-customer','fixed@example.invalid','test-cpf','unused','{}',Date.now());
  const row=await catalog.prepare('SELECT payload FROM catalog_products WHERE id=?').get('gs-014');const product=JSON.parse(row.payload);product.priceCents=10000;await catalog.prepare('UPDATE catalog_products SET payload=? WHERE id=?').run(JSON.stringify(product),'gs-014');
  const input={intent:'Para Mim',deliveryAddress:{cep:'01001000',street:'Praça da Sé',number:'1',neighborhood:'Sé',city:'São Paulo',state:'SP'},items:[{productId:'gs-014',name:'Teste',size:product.sizes[0],quantity:1}],shipping:{priceCents:1}};
  const saved=await saveReservation('fixed-customer',input,selected);assert.equal(saved.shipping.priceCents,2500);
  await assert.rejects(()=>releasePixQuote(saved.id,1,'test-admin'),e=>e.status===409);
  const payment=await releasePixQuote(saved.id,2500,'test-admin');assert.equal(payment.totalCents,12500);
  const automatic=await saveReservation('fixed-customer',{...input,items:[{...input.items[0],unitPriceCents:10000}]},selected);
  const approved=await autoReleaseCheckoutPayment(automatic.id,'fixed-customer');assert.equal(approved.totalCents,12500);
  assert.equal((await autoReleaseCheckoutPayment(automatic.id,'fixed-customer')).totalCents,12500);
  assert.equal(Number((await db.prepare('SELECT COUNT(*) AS count FROM pix_quotes WHERE reservation_id=?').get(automatic.id)).count),1);
  await assert.rejects(()=>autoReleaseCheckoutPayment(automatic.id,'other-customer'),e=>e.status===404);
  const untrusted=await saveReservation('fixed-customer',{...input,items:[{...input.items[0],unitPriceCents:10000}]});assert.equal(untrusted.shipping,undefined);
  assert.equal(await autoReleaseCheckoutPayment(untrusted.id,'fixed-customer'),undefined);
});
const {NextRequest}=await import('next/server');const {POST}=await import('../app/api/shipping/quote/route.ts');const original=globalThis.fetch;
try{globalThis.fetch=lookup('SP');const response=await POST(new NextRequest('https://shop.example.invalid/api/shipping/quote',{method:'POST',headers:{Origin:'https://shop.example.invalid','Content-Type':'application/json'},body:JSON.stringify({postalCode:'01001000',items:[{productId:'gs-014',quantity:1}],state:'AM',priceCents:1})}));assert.equal(response.status,200);const result=await response.json();assert.equal(result.quote.state,'SP');assert.equal(result.quote.services[0].priceCents,2500);}finally{globalThis.fetch=original;}
if(process.env.FIXED_SHIPPING_LIVE==='true'){const quote=await quoteFixedShipping([item],'01001000');assert.equal(quote.state,'SP');console.log('LIVE: CEP público validado; PAC R$ '+(quote.services[0].priceCents/100).toFixed(2));}
console.log('PASS: 27 UFs, tabela derivada de amostras Hotprint, CEP validado, seleção e preço conferidos no servidor, frete persistido no pedido, cobrança preservada, total correto e dados falsificados rejeitados. Sem acesso CWS ou compra de fretes.');
