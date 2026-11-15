/* eslint-disable @typescript-eslint/no-require-imports */
const fs=require('fs'),ts=require('typescript'),path=require('path');
for(const file of ['lib/server/accounts.ts','lib/server/catalog-db.ts']){
let s=fs.readFileSync(file,'utf8');s=s.replace(/import \{ DatabaseSync \} from "node:sqlite";/,'import {openStoreDatabase,type StoreDatabase} from "./store-database";').replace(/import \{ mkdirSync \} from "node:fs";\r?\n/,'').replace(/import \{ dirname,\s*resolve \} from "node:path";\r?\n/,'').replace('database:DatabaseSync|undefined','database:StoreDatabase|undefined').replace('database: DatabaseSync | undefined','database: StoreDatabase | undefined');
if(file.includes('accounts'))s=s.replace(/  const filename=resolve\([\s\S]*?database=new DatabaseSync\(filename,\{timeout:5000\}\);/,'  database=await openStoreDatabase("accounts");');
else s=s.replace(/  const filename = resolve\([\s\S]*?const db = new DatabaseSync\(filename, \{ timeout: 5000 \}\);/,'  const db = await openStoreDatabase("catalog");').replace('for (const product of products) insert.run(', 'for (const product of products) await insert.run(');
fs.writeFileSync(file,s);
}
let o=fs.readFileSync('lib/server/order-lifecycle.ts','utf8').replace('import type {DatabaseSync} from "node:sqlite";','import {cloudDatabase,type StoreDatabase} from "./store-database";').replaceAll('db:DatabaseSync','db:StoreDatabase');
o=o.replace('  const filename=resolve(', '  if(cloudDatabase())return "inventory";\n  const filename=resolve(');fs.writeFileSync('lib/server/order-lifecycle.ts',o);
let a=fs.readFileSync('app/admin/page.tsx','utf8').replace('const admin = adminIdentity(', 'const admin = await adminIdentity(').replace('  cleanupExpiredOrders();','  await cleanupExpiredOrders();').replace('initialProducts={readCatalog(true)}','initialProducts={await readCatalog(true)}');fs.writeFileSync('app/admin/page.tsx',a);
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(d,x.name)):[path.join(d,x.name)]);}
for(const file of walk('app/api').filter(p=>p.endsWith('route.ts'))){
let s=fs.readFileSync(file,'utf8'),sf=ts.createSourceFile(file,s,ts.ScriptTarget.Latest,true),edits=[];
for(const n of sf.statements)if(ts.isFunctionDeclaration(n)&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)&&n.name&&/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(n.name.text)&&n.body){
edits.push([n.body.getStart(sf)+1,n.body.getStart(sf)+1,'return withStoreRequest(async()=>{']);edits.push([n.body.end-1,n.body.end-1,'});']);}
if(edits.length){edits.sort((a,b)=>b[0]-a[0]);for(const[a,b,t]of edits)s=s.slice(0,a)+t+s.slice(b);s='import {withStoreRequest} from "@/lib/server/store-database";\n'+s;fs.writeFileSync(file,s);}
}
