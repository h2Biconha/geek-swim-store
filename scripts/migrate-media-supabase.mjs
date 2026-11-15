import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';
process.loadEnvFile('.env.cloud.local');const origin=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,bucket='geekswim-media',headers={apikey:key,Authorization:'Bearer '+key};if(!key)throw Error('Acesso Storage ausente');
async function req(path,method='GET',body){return fetch(origin+'/storage/v1/'+path,{method,headers:{...headers,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});}
let response=await req('bucket/'+bucket);if(response.status===404||response.status===400)response=await req('bucket','POST',{id:bucket,name:bucket,public:false,file_size_limit:5242880,allowed_mime_types:['image/webp']});
if(!response.ok)throw Error('Não foi possível configurar o bucket: '+response.status);
const folder=JSON.parse(readFileSync('output/infraestrutura/inventario.json')).backup,manifest=JSON.parse(readFileSync(folder+'/manifest.json')),result=[];
for(const file of manifest.files.filter(f=>f.name.startsWith('uploads/'))){
const name=file.name.split('/').pop(),bytes=readFileSync(folder+'/'+file.name),url=origin+'/storage/v1/object/'+bucket+'/'+name;
const before=await fetch(url,{headers});
if(!before.ok){const upload=await fetch(url,{method:'POST',headers:{...headers,'Content-Type':'image/webp','x-upsert':'false'},body:bytes});if(!upload.ok)throw Error('Upload falhou '+upload.status);}
const after=await fetch(url,{headers});if(!after.ok)throw Error('Leitura falhou');
const hash=createHash('sha256').update(Buffer.from(await after.arrayBuffer())).digest('hex');if(hash!==file.sha256)throw Error('Hash divergente');
result.push({name,verified:true});}
writeFileSync('output/infraestrutura/storage-supabase.json',JSON.stringify({bucket,public:false,images:result},null,2));console.log(JSON.stringify({migratedImages:result.length,hashesVerified:true,bucketPublic:false}));
