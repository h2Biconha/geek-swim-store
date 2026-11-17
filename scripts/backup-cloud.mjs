import {Client} from 'pg';
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {inside,sha256,postgresEnvironment,pgTool,verifyCloudBackup} from './cloud-backup-lib.mjs';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
for(const key of ['DATABASE_URL','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'])if(!process.env[key])throw Error('Configure '+key+' no ambiente privado.');
const storage=new URL(process.env.SUPABASE_URL);
if(storage.protocol!=='https:'||storage.username||storage.password)throw Error('Storage exige HTTPS.');
const bucket=process.env.SUPABASE_STORAGE_BUCKET||'geekswim-media';
const folder=resolve('.store/backups/cloud-'+new Date().toISOString().replace(/[:.]/g,'-'));
mkdirSync(folder,{recursive:true,mode:0o700});
const env=postgresEnvironment(process.env.DATABASE_URL,folder);
const client=new Client({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:true,...(process.env.SUPABASE_DB_CA_BASE64?{ca:Buffer.from(process.env.SUPABASE_DB_CA_BASE64,'base64').toString('utf8')}:{})}});
try{
  await client.connect();
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const {rows:[{snapshot}]}=await client.query('SELECT pg_export_snapshot() AS snapshot');
  const {rows:objects}=await client.query('SELECT name,metadata FROM storage.objects WHERE bucket_id=$1 ORDER BY name',[bucket]);
  const {rows:counts}=await client.query("SELECT tablename FROM pg_tables WHERE schemaname='geekswim' ORDER BY tablename");
  for(const table of counts){if(!/^[a-z_]+$/.test(table.tablename))throw Error('Tabela inesperada.');const result=await client.query('SELECT count(*) AS n FROM geekswim."'+table.tablename+'"');table.count=Number(result.rows[0].n);}
  await pgTool('pg_dump',['--format=custom','--schema=geekswim','--no-owner','--no-privileges','--snapshot='+snapshot,'--file='+join(folder,'database.dump')],env);
  const files=[];
  for(const object of objects){
    const name='uploads/'+object.name,path=inside(folder,name);
    const url=new URL('/storage/v1/object/'+encodeURIComponent(bucket)+'/'+object.name.split('/').map(encodeURIComponent).join('/'),storage);
    const response=await fetch(url,{redirect:'error',headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+process.env.SUPABASE_SERVICE_ROLE_KEY},signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('Falha ao copiar mídia. Backup não concluído.');
    const bytes=Buffer.from(await response.arrayBuffer());
    if(object.metadata?.size!=null&&Number(object.metadata.size)!==bytes.length)throw Error('Mídia alterada durante o backup.');
    mkdirSync(dirname(path),{recursive:true,mode:0o700});writeFileSync(path,bytes,{mode:0o600});
    files.push({name,bytes:bytes.length,sha256:sha256(bytes)});
  }
  const {rows:catalog}=await client.query('SELECT payload FROM geekswim.catalog_products');
  const saved=new Set(objects.map(o=>o.name));
  for(const row of catalog){
    const product=JSON.parse(row.payload);
    for(const url of [product.imageUrl,...(product.gallery||[]).map(photo=>photo.imageUrl)]){
      if(typeof url==='string'&&url.startsWith('/media/')&&!saved.has(url.slice(7)))throw Error('Imagem referenciada no catálogo está ausente do Storage.');
    }
  }
  await client.query('COMMIT');
  const dump=readFileSync(join(folder,'database.dump'));
  files.unshift({name:'database.dump',bytes:dump.length,sha256:sha256(dump)});
  writeFileSync(join(folder,'manifest.json'),JSON.stringify({version:1,provider:'supabase',createdAt:new Date().toISOString(),bucket,tables:counts,objects:objects.length,files},null,2),{mode:0o600});
  verifyCloudBackup(folder);
  console.log('Backup cloud concluído e verificado:',folder);
}catch(error){await client.query('ROLLBACK').catch(()=>{});console.error('Backup cloud não concluído:',error instanceof Error&&/^(Configure|pg_|Mídia|Imagem|Falha|Tabela)/.test(error.message)?error.message:'Verifique conexão, permissões e utilitários PostgreSQL.');process.exitCode=1;}finally{await client.end();}
