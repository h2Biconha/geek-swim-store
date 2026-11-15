import "server-only";
import {createHmac,randomBytes} from "node:crypto";
import {catalogDatabase} from "./catalog-db";
import {readCatalog} from "./catalog";
import {AccountError} from "./errors";
async function database(){const db=(await catalogDatabase());(await db.exec("CREATE TABLE IF NOT EXISTS product_views(day TEXT NOT NULL,product_id TEXT NOT NULL,viewer TEXT NOT NULL,bucket INTEGER NOT NULL,PRIMARY KEY(day,product_id,viewer,bucket));CREATE INDEX IF NOT EXISTS product_views_day ON product_views(day)"));(await db.prepare("INSERT OR IGNORE INTO catalog_meta VALUES('analytics-secret',?)").run(randomBytes(32).toString("hex")));return db;}
export async function recordProductView(id:unknown,token:string){
  if(typeof id!=="string"||!(await readCatalog()).some(p=>p.id===id))throw new AccountError("Produto indisponível.",400);
  const db=(await database()),now=Date.now(),day=new Date(now).toISOString().slice(0,10),secret=String((await db.prepare("SELECT value FROM catalog_meta WHERE key='analytics-secret'").get())!.value);
  const viewer=createHmac("sha256",secret).update(day+":"+token).digest("hex");
  (await db.prepare("DELETE FROM product_views WHERE day<=?").run(new Date(now-90*86400000).toISOString().slice(0,10)));
  (await db.prepare("INSERT OR IGNORE INTO product_views VALUES(?,?,?,?)").run(day,id,viewer,Math.floor(now/30000)));
}
export async function productRanking(days:number){
  const since=new Date(Date.now()-(days-1)*86400000).toISOString().slice(0,10),db=(await database());
  const counts=new Map((await db.prepare("SELECT product_id,COUNT(*) AS views FROM product_views WHERE day>=? GROUP BY product_id").all(since)).map(row=>[String(row.product_id),Number(row.views)]));
  const products=(await readCatalog(true)).map(product=>({id:product.id,name:product.name,slug:product.slug,status:product.status,views:counts.get(product.id)||0})).sort((a,b)=>b.views-a.views||a.name.localeCompare(b.name));
  return {days,since,totalViews:products.reduce((n,p)=>n+p.views,0),products};
}
