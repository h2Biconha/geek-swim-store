import "server-only";
import {readFile,mkdir,writeFile,rename} from "node:fs/promises";
import {resolve} from "node:path";
const cloud=()=>process.env.GEEK_SWIM_UPLOADS_PROVIDER==="supabase";
function storageRequest(name:string,method="GET",bytes?:Buffer){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,bucket=process.env.SUPABASE_STORAGE_BUCKET||"geekswim-media";
 if(!url||!key)throw Error("Armazenamento não configurado");
 return fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(name)}`,{method,headers:{apikey:key,Authorization:`Bearer ${key}`,...(bytes?{"Content-Type":"image/webp","x-upsert":"false"}:{})},body:bytes?new Uint8Array(bytes):undefined,cache:"no-store",signal:AbortSignal.timeout(15000)});
}
export async function saveMedia(name:string,bytes:Buffer){
 if(!/^[0-9a-f-]{36}\.webp$/.test(name))throw Error("Nome inválido");
 if(cloud()){const response=await storageRequest(name,"POST",bytes);if(!response.ok)throw Error("Não foi possível salvar a imagem");return;}
 const directory=resolve(/* turbopackIgnore: true */ process.env.GEEK_SWIM_UPLOADS_PATH||".store/uploads");await mkdir(directory,{recursive:true});const temp=resolve(directory,name+".tmp");await writeFile(temp,bytes,{flag:"wx"});await rename(temp,resolve(directory,name));
}
export async function loadMedia(name:string){
 if(!/^[0-9a-f-]{36}\.webp$/.test(name))return null;
 if(cloud()){const response=await storageRequest(name);if(response.status===404||response.status===400)return null;if(!response.ok)throw Error("Armazenamento indisponível");return new Uint8Array(await response.arrayBuffer());}
 try{return new Uint8Array(await readFile(/* turbopackIgnore: true */ resolve(process.env.GEEK_SWIM_UPLOADS_PATH||".store/uploads",name)));}catch{return null;}
}
