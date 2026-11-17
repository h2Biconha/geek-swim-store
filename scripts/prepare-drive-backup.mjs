import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { verifyCloudBackup, sha256 } from './cloud-backup-lib.mjs';

// This package contains only the verified DB dump and media. Never package .env or keys.
const root=resolve('.store/backups'),vault=resolve('.store/drive-backups');
mkdirSync(vault,{recursive:true,mode:0o700});
const keyPath=resolve('.store/backup-encryption.key');
if(!existsSync(keyPath))writeFileSync(keyPath,randomBytes(32),{mode:0o600,flag:'wx'});
const key=readFileSync(keyPath);if(key.length!==32)throw Error('Chave de backup inválida.');
let folder;
if(process.argv[2]==='--existing'){
  folder=resolve(process.argv[3]||'');
  if(!folder.startsWith(root+ (process.platform==='win32'?'\\':'/')))throw Error('Backup deve estar em .store/backups.');
}else{
  const before=new Set(existsSync(root)?readdirSync(root):[]);
  const result=spawnSync(process.execPath,['scripts/backup-cloud.mjs'],{env:process.env,stdio:'inherit',windowsHide:true});
  if(result.error||result.status!==0)throw Error('Backup cloud falhou; nada será enviado.');
  const created=readdirSync(root).filter(name=>!before.has(name)&&existsSync(join(root,name,'manifest.json')));
  if(created.length!==1)throw Error('Não foi possível identificar o backup concluído.');
  folder=join(root,created[0]);
}
const manifest=verifyCloudBackup(folder),name='geekswim-'+manifest.createdAt.replace(/[:.]/g,'-');
const packed=join(vault,name+'.tar.gz'),archive=join(vault,name+'.gsbackup');
try{
  const args=['-czf',packed,'-C',folder,'--','manifest.json',...manifest.files.map(file=>file.name)];
  const tar=spawnSync('tar',args,{stdio:'ignore',windowsHide:true});
  if(tar.error||tar.status!==0)throw Error('Empacotamento falhou.');
  const input=readFileSync(packed),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
  const ciphertext=Buffer.concat([cipher.update(input),cipher.final()]);
  const header=Buffer.from('GSBACKUP1'),tag=cipher.getAuthTag();
  const bytes=Buffer.concat([header,iv,tag,ciphertext]);
  writeFileSync(archive,bytes,{mode:0o600});
  const saved=readFileSync(archive),decipher=createDecipheriv('aes-256-gcm',key,saved.subarray(9,21));
  decipher.setAuthTag(saved.subarray(21,37));
  const restored=Buffer.concat([decipher.update(saved.subarray(37)),decipher.final()]);
  if(sha256(restored)!==sha256(input))throw Error('Verificação criptográfica falhou.');
  const report={createdAt:manifest.createdAt,archive,bytes:bytes.length,sha256:sha256(bytes),objects:manifest.objects,tables:manifest.tables.length,encrypted:true,verified:true};
  writeFileSync(join(vault,'latest.json'),JSON.stringify(report,null,2),{mode:0o600});
  console.log(JSON.stringify(report));
}finally{if(existsSync(packed))unlinkSync(packed);}
