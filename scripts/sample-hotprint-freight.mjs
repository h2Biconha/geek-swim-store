// Manual research only. The shop never contacts Hotprint at checkout.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const samples=[['BA','41219620'],['RR','69301350'],['DF','70301000'],
 ['AC','69900060'],['AL','57020000'],['AP','68900073'],['AM','69005070'],['BA','40020000'],['CE','60060000'],['DF','70040900'],['ES','29010001'],['GO','74003010'],['MA','65010000'],['MT','78005000'],['MS','79002070'],['MG','30110000'],['PA','66010000'],['PB','58010000'],['PR','80020000'],['PE','50030000'],['PI','64000040'],['RJ','20040002'],['RN','59025010'],['RS','90010000'],['RO','76801059'],['RR','69301010'],['SC','88010000'],['SP','01001000'],['SE','49010000'],['TO','77001002'],
 ['SP','13010000'],['SP','14010000'],['MG','36010000'],['RJ','25620000'],['PR','86010000'],['SC','89160000'],['RS','97010000'],['BA','44001000'],['PE','55002000'],['CE','63010000'],['GO','75020010'],['MT','78550000'],['PA','68500000'],['AM','69151000'],
];
const store='https://hotprinti.com.br/USER103I4952/product/c013fd45-de8b-41c6-960c-af5eb8f92f2e/';
const path='.store/hotprint-freight-samples.json';mkdirSync('.store',{recursive:true});
const report=existsSync(path)&&!process.argv.includes('--refresh')?JSON.parse(readFileSync(path,'utf8')):{source:store,originPostalCode:'08150000',referenceProduct:'Camiseta Oversized Summer Break — Laranja',parcel:{weightGrams:1000,lengthCm:36,widthCm:26,heightCm:5},samples:[]};
const clean=html=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
async function sample([expectedState,postalCode]){
 if(report.samples.some(row=>row.postalCode===postalCode&&row.services?.length))return;
 if(report.errors?.some(row=>row.postalCode===postalCode))return;
 try{
  const address=await (await fetch('https://viacep.com.br/ws/'+postalCode+'/json/',{signal:AbortSignal.timeout(15000)})).json();
  if(address.erro||address.uf!==expectedState||!address.localidade)throw Error('CEP de referência não validado');
  const response=await fetch(store+'?calculate_cep='+postalCode.slice(0,5)+'-'+postalCode.slice(5),{redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Consulta Hotprint indisponível');
  const html=await response.text(),start=html.indexOf('Simulação de Envio');
  if(start<0)throw Error('Sem simulação de frete');
  const table=html.slice(start,start+12000).match(/<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1]||'';
  const services=[...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(row=>{
   const cells=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell=>clean(cell[1]));
   if(cells.length!==3||!['PAC','SEDEX'].includes(cells[0]))return [];
   const days=cells[1].match(/^(\d+) dias? úteis$/),price=cells[2].match(/^R\$\s*(\d+(?:\.\d{3})*),(\d{2})$/);
   if(!days||!price)throw Error('Resposta inesperada');
   return [{name:cells[0],priceCents:Number(price[1].replaceAll('.',''))*100+Number(price[2]),transitDays:Number(days[1])}];
  });
  if(!services.length)throw Error('Sem PAC/SEDEX neste destino');
  const row={state:expectedState,city:address.localidade,postalCode,observedAt:new Date().toISOString(),services};
  report.samples=report.samples.filter(row=>row.postalCode!==postalCode);report.samples.push(row);
  console.log(expectedState+' '+address.localidade+': '+services.map(s=>s.name+' '+(s.priceCents/100).toFixed(2)).join(' / '));
 }catch(error){report.errors??=[];report.errors.push({state:expectedState,postalCode,message:error.message,at:new Date().toISOString()});console.log(expectedState+' '+postalCode+': pendente');}
 writeFileSync(path,JSON.stringify(report,null,2),{mode:0o600});
}
for(let i=0;i<samples.length;i+=2){await Promise.all(samples.slice(i,i+2).map(sample));await new Promise(resolve=>setTimeout(resolve,350));}
const states=[...new Set(samples.map(row=>row[0]))];
const missing=states.filter(state=>!report.samples.some(row=>row.state===state&&row.services.some(s=>s.name==='PAC')&&row.services.some(s=>s.name==='SEDEX')));
console.log(JSON.stringify({completeStates:states.length-missing.length,samples:report.samples.length,missing}));
if(missing.length)process.exitCode=1;
