import {Client} from 'pg';
import {existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {verifyCloudBackup,postgresEnvironment,pgTool} from './cloud-backup-lib.mjs';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
const target=process.env.GEEK_SWIM_RESTORE_TEST_DATABASE_URL;
if(!target||!process.argv[2])throw Error('Informe backup e GEEK_SWIM_RESTORE_TEST_DATABASE_URL de um banco descartável vazio.');
if(target===process.env.DATABASE_URL)throw Error('O destino não pode ser a conexão de produção.');
const folder=resolve(process.argv[2]),manifest=verifyCloudBackup(folder),certs=mkdtempSync(join(tmpdir(),'gs-restore-'));
const client=new Client({connectionString:target,ssl:{rejectUnauthorized:true,...(process.env.SUPABASE_DB_CA_BASE64?{ca:Buffer.from(process.env.SUPABASE_DB_CA_BASE64,'base64').toString('utf8')}:{})}});
try{
  await client.connect();
  const {rows:[{present}]}=await client.query("SELECT EXISTS(SELECT 1 FROM pg_namespace WHERE nspname='geekswim') AS present");
  if(present)throw Error('Destino já contém schema geekswim. Ensaio interrompido sem alterações.');
  await pgTool('pg_restore',['--exit-on-error','--single-transaction','--no-owner','--no-privileges','--dbname='+new URL(target).pathname.slice(1),join(folder,'database.dump')],postgresEnvironment(target,certs));
  // Host, user and password are inherited through PG* variables, never arguments.
  await client.query('REVOKE ALL ON SCHEMA geekswim FROM PUBLIC');
  await client.query('REVOKE ALL ON ALL TABLES IN SCHEMA geekswim FROM PUBLIC');
  for(const table of manifest.tables){
    if(!/^[a-z_]+$/.test(table.tablename))throw Error('Tabela inválida no manifesto.');
    const {rows:[{n}]}=await client.query('SELECT count(*) AS n FROM geekswim."'+table.tablename+'"');
    if(Number(n)!==table.count)throw Error('Contagem divergente: '+table.tablename);
  }
  console.log('PASS: dump restaurado em destino vazio, contagens conferidas e mídias verificadas localmente. Destino preservado para inspeção; nenhum Storage remoto foi alterado.');
}catch{console.error('Ensaio de restauração não aprovado. Confira destino vazio, permissões e versão do PostgreSQL.');process.exitCode=1;}finally{await client.end();}
