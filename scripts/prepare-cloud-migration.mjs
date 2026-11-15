import {DatabaseSync,backup} from 'node:sqlite';
import {existsSync,mkdirSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
const base=resolve('.store/cloud-migration'),folder=join(base,new Date().toISOString().replace(/[:.]/g,'-'));
mkdirSync(folder,{recursive:true,mode:0o700});
const sources={accounts:resolve(process.env.GEEK_SWIM_DATABASE_PATH||'.store/geek-swim.sqlite'),catalog:resolve(process.env.GEEK_SWIM_CATALOG_DATABASE_PATH||'.store/catalog.sqlite')};
for(const f of Object.values(sources))if(!existsSync(f))throw Error('Banco local não localizado.');
const lock=new DatabaseSync(sources.accounts,{timeout:10000});lock.prepare('ATTACH DATABASE ? AS inventory').run(sources.catalog);lock.exec('BEGIN IMMEDIATE');
const manifest={createdAt:new Date().toISOString(),externalChanges:false,tables:{},files:[],notes:['Cópia privada: contém dados de contas. Não publicar, commitar nem enviar em chat.','Migração ainda não executada. Sessões ativas devem ser revogadas na migração; preservar hashes de senha e identidades.']};
try{
for(const [kind,file] of Object.entries(sources)){
const src=new DatabaseSync(file,{readOnly:true,timeout:10000});try{await backup(src,join(folder,kind+'.sqlite'));}finally{src.close();}
const copy=new DatabaseSync(join(folder,kind+'.sqlite'),{readOnly:true});try{
if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Falha de integridade.');
const tables=copy.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
manifest.tables[kind]=tables.map(t=>{if(!/^[a-z_]+$/.test(t.name))throw Error('Identificador inesperado');return {name:t.name,rows:copy.prepare('SELECT count(*) AS n FROM '+t.name).get().n,columns:copy.prepare('PRAGMA table_info('+t.name+')').all().map(c=>({name:c.name,type:c.type,notnull:c.notnull,pk:c.pk}))};});
if(kind==='catalog'){
const rows=copy.prepare('SELECT * FROM catalog_products').all();writeFileSync(join(folder,'catalog-products.json'),JSON.stringify(rows,null,2),{mode:0o600});
const files=new Set(rows.flatMap(r=>JSON.parse(r.payload).gallery.map(g=>g.imageUrl)).filter(Boolean));
mkdirSync(join(folder,'uploads'));
for(const url of files){const name=url.split('/').pop();if(!/^[0-9a-f-]{36}\.webp$/.test(name))throw Error('Imagem inválida');copyFileSync(join(resolve(process.env.GEEK_SWIM_UPLOADS_PATH||'.store/uploads'),name),join(folder,'uploads',name));manifest.files.push('uploads/'+name);}
}
}finally{copy.close();}
manifest.files.push(kind+'.sqlite');
}
manifest.files.push('catalog-products.json');
manifest.files=manifest.files.map(name=>({name,sha256:createHash('sha256').update(readFileSync(join(folder,name))).digest('hex')}));
writeFileSync(join(folder,'manifest.json'),JSON.stringify(manifest,null,2),{mode:0o600});
const report={createdAt:manifest.createdAt,externalChanges:false,backup:relative(process.cwd(),folder).replaceAll('\\','/'),integrity:'ok',databases:2,images:manifest.files.filter(x=>x.name.startsWith('uploads/')).length,tables:Object.fromEntries(Object.entries(manifest.tables).map(([k,v])=>[k,v.map(t=>({name:t.name,rows:t.rows}))]))};
mkdirSync('output/infraestrutura',{recursive:true});writeFileSync('output/infraestrutura/inventario.json',JSON.stringify(report,null,2));console.log(JSON.stringify({backupCreated:true,integrity:'ok',databases:2,images:report.images,externalChanges:false}));
}finally{lock.exec('ROLLBACK');lock.close();}
