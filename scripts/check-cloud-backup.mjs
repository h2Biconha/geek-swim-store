import {resolve,join} from 'node:path';
import {verifyCloudBackup,pgTool} from './cloud-backup-lib.mjs';
if(!process.argv[2])throw Error('Informe a pasta de backup cloud.');
const folder=resolve(process.argv[2]),manifest=verifyCloudBackup(folder);
await pgTool('pg_restore',['--list',join(folder,'database.dump')],process.env);
console.log('PASS: hashes, tamanhos e estrutura do dump; '+manifest.objects+' mídias. A restauração exige ensaio separado.');
