import './test-server-loader.mjs';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const temp=mkdtempSync(join(tmpdir(),'geekswim-expiry-'));
Object.assign(process.env,{DATABASE_URL:'',GEEK_SWIM_DATABASE_PATH:join(temp,'accounts.sqlite'),GEEK_SWIM_CATALOG_DATABASE_PATH:join(temp,'catalog.sqlite'),STRIPE_PAYMENTS_ENABLED:'false'});
const {withStoreRequest}=await import('../lib/server/store-database.ts');
const {accountDatabase,saveReservation}=await import('../lib/server/accounts.ts');
const {catalogDatabase}=await import('../lib/server/catalog-db.ts');
const {expireOrders}=await import('../lib/server/order-lifecycle.ts');
await withStoreRequest(async()=>{
 const db=await accountDatabase(),catalog=await catalogDatabase();
 await db.prepare('INSERT INTO customers VALUES(?,?,?,?,?,?)').run('expiry-owner','expiry@example.invalid','expiry-fixture','unused','{}',Date.now());
 const row=await catalog.prepare("SELECT id,payload FROM catalog_products WHERE status='published' LIMIT 1").get();
 const product=JSON.parse(row.payload);product.stock=5;
 await catalog.prepare('UPDATE catalog_products SET payload=? WHERE id=?').run(JSON.stringify(product),String(row.id));
 const create=()=>saveReservation('expiry-owner',{intent:'Para Mim',items:[{productId:String(row.id),name:product.name,size:product.sizes[0],quantity:1}]});
 const first=await create(),second=await create();
 for(const order of [first,second]){
  order.expiresAt=new Date(Date.now()-1000).toISOString();
  await db.prepare('UPDATE reservations SET payload=? WHERE id=?').run(JSON.stringify(order),order.id);
 }
 let attempts=0;const diagnostics=[],original=console.error;
 console.error=(...args)=>diagnostics.push(args);
 try{
  await assert.doesNotReject(()=>expireOrders(db,async()=>{attempts++;throw Error('Provider outage containing private upstream diagnostics');}));
 }finally{console.error=original;}
 assert.equal(attempts,1,'Uma falha deve adiar o restante do lote, sem repetir chamadas lentas.');
 assert.equal(diagnostics.length,1);
 assert(!JSON.stringify(diagnostics).includes('private upstream diagnostics'));
 for(const order of [first,second])assert.equal(JSON.parse((await db.prepare('SELECT payload FROM reservations WHERE id=?').get(order.id)).payload).status,'request_prepared');
 assert.equal(JSON.parse((await catalog.prepare('SELECT payload FROM catalog_products WHERE id=?').get(String(row.id))).payload).stock,3,'Não liberar estoque sem encerrar o pagamento.');
 const fresh=await create();assert.equal(fresh.status,'request_prepared','Um novo checkout continua podendo ser criado.');
 await expireOrders(db);
 for(const order of [first,second])assert.equal(JSON.parse((await db.prepare('SELECT payload FROM reservations WHERE id=?').get(order.id)).payload).status,'expired');
 assert.equal(JSON.parse((await catalog.prepare('SELECT payload FROM catalog_products WHERE id=?').get(String(row.id))).payload).stock,4,'A nova tentativa libera apenas os pedidos expirados.');
});
console.log('PASS: falha ao encerrar pagamento não derruba a limpeza/checkout; lote é adiado, estoque permanece reservado e a próxima tentativa recupera os pedidos.');
