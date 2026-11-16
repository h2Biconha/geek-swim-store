import{execFileSync}from'node:child_process';import{readFileSync,existsSync}from'node:fs';
if(existsSync('.env.cloud.local'))process.loadEnvFile('.env.cloud.local');
const files=execFileSync('git',['diff','--cached','--name-only','--diff-filter=ACM'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
const secrets=['SUPABASE_DB_PASSWORD','DATABASE_URL','SUPABASE_SERVICE_ROLE_KEY','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'].map(k=>process.env[k]).filter(v=>v&&v.length>=8);
if(existsSync('.env.stripe.local')){const config=readFileSync('.env.stripe.local','utf8');for(const key of ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET']){const match=config.match(new RegExp('^'+key+'=(.+)$','m'));if(match)secrets.push(match[1].trim());}}
if(existsSync('.store/admin-access-cloud.txt')){const m=readFileSync('.store/admin-access-cloud.txt','utf8').match(/Senha(?: inicial| atual)?:\s*(.+)/);if(m)secrets.push(m[1].trim());}
for(const f of files){if(/^(\.store|output|produtos|\.vercel)\//.test(f)||/^\.env(?!\.example$)/.test(f)||/\.(sqlite|psd|zip)(-|$)/.test(f))throw Error('Arquivo privado no envio: '+f);const bytes=execFileSync('git',['show',':'+f],{maxBuffer:50000000});if(secrets.some(v=>bytes.includes(Buffer.from(v))))throw Error('Credencial privada encontrada em '+f);}
console.log('PASS: '+files.length+' arquivos preparados; nenhum banco local, credencial real ou pack no envio.');
