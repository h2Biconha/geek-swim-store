import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {resolve,relative,isAbsolute,join} from "node:path";
import {createHash} from "node:crypto";
const folder=resolve(process.argv[2]||"");
if(!process.argv[2])throw new Error("Informe a pasta de backup.");
const manifest=JSON.parse(readFileSync(join(folder,"manifest.json"),"utf8"));
for(const file of manifest.files){const path=resolve(folder,file.name),child=relative(folder,path);if(child.startsWith("..")||isAbsolute(child))throw new Error("Caminho inválido no manifesto.");const bytes=readFileSync(path);if(bytes.length!==file.bytes||createHash("sha256").update(bytes).digest("hex")!==file.sha256)throw new Error("Integridade inválida: "+file.name);}
for(const name of ["accounts.sqlite","catalog.sqlite"]){const db=new DatabaseSync(join(folder,name),{readOnly:true});try{if(db.prepare("PRAGMA integrity_check").get().integrity_check!=="ok")throw new Error("Banco corrompido.");}finally{db.close();}}
console.log("PASS: hashes, tamanhos e integridade dos dois bancos do backup.");
