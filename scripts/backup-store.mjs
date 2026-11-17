import {DatabaseSync,backup} from "node:sqlite";
import {existsSync,mkdirSync,readFileSync,readdirSync,copyFileSync,writeFileSync,statSync} from "node:fs";
import {resolve,join,relative,isAbsolute} from "node:path";
import {createHash} from "node:crypto";

if(existsSync(".env.local"))process.loadEnvFile(".env.local");
if(process.env.DATABASE_URL)throw new Error("Operação cloud detectada. Use npm run backup:cloud para copiar PostgreSQL e Storage.");
const accounts=resolve(process.env.GEEK_SWIM_DATABASE_PATH||".store/geek-swim.sqlite"),catalog=resolve(process.env.GEEK_SWIM_CATALOG_DATABASE_PATH||".store/catalog.sqlite"),uploads=resolve(process.env.GEEK_SWIM_UPLOADS_PATH||".store/uploads");
const folder=resolve(".store/backups",new Date().toISOString().replace(/[:.]/g,"-")),insideUploads=relative(uploads,folder);
if(!insideUploads.startsWith("..")&&!isAbsolute(insideUploads))throw new Error("O backup não pode ficar dentro das imagens de origem.");
if(!existsSync(accounts)||!existsSync(catalog))throw new Error("Bancos da loja não encontrados.");
mkdirSync(folder,{recursive:true});
const cleanup=new DatabaseSync(catalog,{timeout:10000});try{if(cleanup.prepare("SELECT name FROM sqlite_master WHERE name='product_views'").get())cleanup.prepare("DELETE FROM product_views WHERE day<=?").run(new Date(Date.now()-90*86400000).toISOString().slice(0,10));}finally{cleanup.close();}
const lock=new DatabaseSync(accounts,{timeout:10000});
if(accounts!==catalog)lock.prepare("ATTACH DATABASE ? AS inventory").run(catalog);
lock.exec("BEGIN IMMEDIATE");
try{
  for(const [source,name]of [[accounts,"accounts.sqlite"],[catalog,"catalog.sqlite"]]){
    const reader=new DatabaseSync(source,{readOnly:true,timeout:10000});try{await backup(reader,join(folder,name));}finally{reader.close();}
    const copy=new DatabaseSync(join(folder,name),{readOnly:true});try{if(copy.prepare("PRAGMA quick_check").get().quick_check!=="ok")throw new Error("Verificação do backup falhou.");}finally{copy.close();}
  }
  mkdirSync(join(folder,"uploads"));
  if(existsSync(uploads))for(const entry of readdirSync(uploads,{withFileTypes:true})){if(entry.isFile()&&/^[a-f0-9-]{36}\.webp$/.test(entry.name))copyFileSync(join(uploads,entry.name),join(folder,"uploads",entry.name));}
  const pix=resolve(process.env.GEEK_SWIM_PIX_CONFIG_PATH||".store/pix.json");if(existsSync(pix))copyFileSync(pix,join(folder,"pix.json"));
  const files=["accounts.sqlite","catalog.sqlite",...readdirSync(join(folder,"uploads")).map(name=>"uploads/"+name),...(existsSync(join(folder,"pix.json"))?["pix.json"]:[])];
  writeFileSync(join(folder,"manifest.json"),JSON.stringify({createdAt:new Date().toISOString(),files:files.map(name=>({name,bytes:statSync(join(folder,name)).size,sha256:createHash("sha256").update(readFileSync(join(folder,name))).digest("hex")}))},null,2),{mode:0o600});
  console.log("Backup consistente e verificado:",folder);
}finally{lock.exec("ROLLBACK");lock.close();}
