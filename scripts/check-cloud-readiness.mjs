import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
const env=process.env;
const present=k=>Boolean(env[k]?.trim());
const services=[
{name:'Supabase',configured:present('DATABASE_URL')&&present('SUPABASE_URL')&&present('SUPABASE_SERVICE_ROLE_KEY'),required:['DATABASE_URL','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY']},
{name:'Stripe teste',configured:/^sk_test_/.test(env.STRIPE_SECRET_KEY||'')&&present('STRIPE_WEBHOOK_SECRET'),required:['STRIPE_SECRET_KEY (sk_test_)','STRIPE_WEBHOOK_SECRET']},
{name:'n8n',configured:present('N8N_WEBHOOK_URL')&&present('N8N_WEBHOOK_TOKEN'),required:['N8N_WEBHOOK_URL','N8N_WEBHOOK_TOKEN']},
{name:'Vercel',configured:existsSync('.vercel/project.json')||present('VERCEL_PROJECT_ID'),required:['Projeto Vercel vinculado']}
];
const sqliteFiles=['lib/server/catalog-db.ts','lib/server/accounts.ts'].filter(f=>readFileSync(f,'utf8').includes('DatabaseSync'));
const blockers=[];
for(const s of services)if(!s.configured)blockers.push(s.name+': acesso ou configuração ainda pendente.');
if(sqliteFiles.length)blockers.push('Runtime ainda usa SQLite síncrono: migrar persistência e transações para PostgreSQL antes de Vercel.');
if(readFileSync('app/api/admin/uploads/route.ts','utf8').includes('writeFile'))blockers.push('Upload ainda usa disco local: integrar Supabase Storage antes de Vercel.');
if(!/^https:\/\//.test(env.GEEK_SWIM_SITE_ORIGIN||''))blockers.push('Origem HTTPS de prévia ainda não definida.');
if(/^sk_live_/.test(env.STRIPE_SECRET_KEY||''))blockers.push('Preparação aceita somente Stripe em modo de teste.');
const report={checkedAt:new Date().toISOString(),ready:blockers.length===0,services:services.map(({name,configured})=>({name,configured})),blockers,externalChanges:false};
mkdirSync('output/infraestrutura',{recursive:true});writeFileSync('output/infraestrutura/preflight.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));if(!report.ready)process.exitCode=1;
