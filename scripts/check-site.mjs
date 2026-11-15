import assert from 'node:assert/strict';
const base=process.env.SITE_TEST_ORIGIN||'http://127.0.0.1:3000';
const response=await fetch(base+'/api/catalog');assert.equal(response.status,200);
const {products}=await response.json();assert.ok(products.length);
const paths=new Set(['/', '/colecoes/solar-mode','/colecoes/essenciais','/departamento/masculino','/departamento/feminino','/departamento/infantil','/presentes','/nossa-historia','/ritual-unboxing','/atendimento','/politicas','/conta','/checkout','/pix','/admin','/indisponivel',...products.map(p=>'/produto/'+p.slug)]);
for(const path of paths){const r=await fetch(base+path);assert.equal(r.status,200,path);assert.equal(r.headers.get('x-content-type-options'),'nosniff',path);const html=await r.text();assert.ok(!html.includes('Application error:'),path);}
const images=new Set(products.flatMap(p=>p.gallery.map(i=>i.imageUrl)).filter(Boolean));
for(const image of images){const r=await fetch(base+image);assert.equal(r.status,200,image);assert.match(r.headers.get('content-type'),/^image\//);}
for(const path of ['/.store/admin-access.txt','/.store/catalog.sqlite','/.env','/produto/inexistente','/media/../../.env']){const r=await fetch(base+path);const html=await r.text();assert.ok(r.status===404||html.includes('Vamos encontrar'),path);}
console.log(`PASS: ${paths.size} páginas, ${images.size} imagens, cabeçalhos e caminhos privados/inexistentes.`);
