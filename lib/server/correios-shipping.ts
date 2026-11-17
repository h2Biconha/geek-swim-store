import "server-only";
import {createHash} from "node:crypto";
import {SHIPPING_POLICY,type ShippingQuote,type ShippingService} from "@/lib/shipping";
import {AccountError} from "./errors";
import {shippingParcel,type ParcelItem} from "./shipping-parcel";

const unavailable=()=>new AccountError("A consulta automática de frete está indisponível. A equipe confirma o valor antes do pagamento.",503);
let tokenCache:{key:string;token:string;expires:number}|undefined;
const quoteCache=new Map<string,{expires:number;value:ShippingQuote}>();
function environment(){
  const value=process.env.CORREIOS_ENVIRONMENT||"production";
  if(value!=="production"&&value!=="homologation")throw unavailable();
  return value;
}
function base(){return environment()==="homologation"?"https://apihom.correios.com.br":"https://api.correios.com.br";}
export function correiosConfigured(){return Boolean(process.env.CORREIOS_API_TOKEN||(process.env.CORREIOS_USER&&process.env.CORREIOS_API_PASSWORD&&process.env.CORREIOS_POSTING_CARD));}
async function jsonRequest(path:string,options:RequestInit,send:typeof fetch){
  const response=await send(base()+path,{...options,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000),headers:{Accept:"application/json",...options.headers}});
  if(response.status===401)tokenCache=undefined;
  if(!response.ok)throw unavailable();
  const reader=response.body?.getReader();if(!reader)throw unavailable();
  const decoder=new TextDecoder();let bytes=0,text="";
  try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>262144){await reader.cancel();throw unavailable();}text+=decoder.decode(chunk.value,{stream:true});}return JSON.parse(text+decoder.decode()) as unknown;}finally{reader.releaseLock();}
}
async function accessToken(send:typeof fetch){
  if(process.env.CORREIOS_API_TOKEN)return process.env.CORREIOS_API_TOKEN;
  if(!correiosConfigured())throw unavailable();
  const credentials=[base(),process.env.CORREIOS_USER,process.env.CORREIOS_API_PASSWORD,process.env.CORREIOS_POSTING_CARD].join(":");
  const key=createHash("sha256").update(credentials).digest("hex");
  if(send===fetch&&tokenCache?.key===key&&tokenCache.expires>Date.now())return tokenCache.token;
  const result=await jsonRequest("/token/v1/autentica/cartaopostagem",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Basic "+Buffer.from(process.env.CORREIOS_USER+":"+process.env.CORREIOS_API_PASSWORD).toString("base64")},body:JSON.stringify({numero:process.env.CORREIOS_POSTING_CARD})},send);
  if(!result||typeof result!=="object"||!("token"in result)||typeof result.token!=="string"||!result.token||result.token.length>16384)throw unavailable();
  // Cache conservatively for five minutes, never beyond the advertised expiry.
  const raw="expiraEm"in result?String(result.expiraEm):"";
  const expiration=Date.parse(/[zZ]|[+-]\d{2}:\d{2}$/.test(raw)?raw:raw+"-03:00");
  if(Number.isFinite(expiration)&&expiration<=Date.now()+30000)throw unavailable();
  if(send===fetch)tokenCache={key,token:result.token,expires:Math.min(Date.now()+300000,Number.isFinite(expiration)?expiration-30000:Date.now()+30000)};
  return result.token;
}
function rows(value:unknown):Record<string,unknown>[]{
  if(!Array.isArray(value)||value.length>100)throw unavailable();
  return value.filter((row):row is Record<string,unknown>=>Boolean(row)&&typeof row==="object"&&!Array.isArray(row));
}
export function correiosServices(prices:unknown,deadlines:unknown,services:{code:string;name:string}[]):ShippingService[]{
  const priceRows=rows(prices),deadlineRows=rows(deadlines);
  const result=services.flatMap(service=>{
    const price=priceRows.find(row=>row.coProduto===service.code),deadline=deadlineRows.find(row=>row.coProduto===service.code);
    if(!price||!deadline||price.txErro||deadline.txErro)return [];
    const money=typeof price.pcFinal==="string"?price.pcFinal.match(/^(\d{1,6}),(\d{2})$/):null;
    const days=typeof deadline.prazoEntrega==="number"?deadline.prazoEntrega:typeof deadline.prazoEntrega==="string"&&/^\d{1,3}$/.test(deadline.prazoEntrega)?Number(deadline.prazoEntrega):NaN;
    if(!money||!Number.isInteger(days)||days<0||days>120)return [];
    const priceCents=Number(money[1])*100+Number(money[2]);
    if(!Number.isSafeInteger(priceCents)||priceCents<=0||priceCents>1000000)return [];
    return [{...service,priceCents,transitDays:days,homeDelivery:deadline.entregaDomiciliar==="S"?true:deadline.entregaDomiciliar==="N"?false:null,deliveryOnSaturday:deadline.entregaSabado==="S"}];
  });
  if(!result.length)throw new AccountError("Não há serviço de entrega disponível para este pedido e CEP. Fale com o atendimento.",409);
  return result;
}
export async function quoteCorreios(items:ParcelItem[],postalCode:unknown,send:typeof fetch=fetch):Promise<ShippingQuote>{
  if(typeof postalCode!=="string"||!/^\d{5}-?\d{3}$/.test(postalCode.trim())||/^0+$/.test(postalCode.replace(/\D/g,"")))throw new AccountError("Informe um CEP válido com oito dígitos.");
  const parcel=shippingParcel(items),destination=postalCode.replace(/\D/g,"");
  if(!correiosConfigured())throw unavailable();
  const services=[{code:process.env.CORREIOS_PAC_SERVICE||"03298",name:"PAC"},{code:process.env.CORREIOS_SEDEX_SERVICE||"03220",name:"SEDEX"}];
  if(services.some(service=>!/^\d{5}$/.test(service.code))||services[0].code===services[1].code)throw unavailable();
  const mode=environment();
  if(mode==="homologation"&&process.env.NODE_ENV==="production")throw unavailable();
  const credentialKey=createHash("sha256").update([process.env.CORREIOS_API_TOKEN,process.env.CORREIOS_USER,process.env.CORREIOS_API_PASSWORD,process.env.CORREIOS_POSTING_CARD,process.env.CORREIOS_CONTRACT,process.env.CORREIOS_REGIONAL].join(":")).digest("hex");
  const key=JSON.stringify({mode,credentialKey,parcel,destination,services}),now=Date.now();
  const cached=quoteCache.get(key);if(send===fetch&&cached&&cached.expires>now)return {...cached.value,quantity:items.reduce((sum,item)=>sum+item.quantity,0)};
  try{
    const token=await accessToken(send),headers={"Content-Type":"application/json",Authorization:"Bearer "+token};
    const contract=process.env.CORREIOS_CONTRACT,regional=process.env.CORREIOS_REGIONAL;
    if(contract&&(!/^\d{1,20}$/.test(contract)||!regional||!/^\d{1,3}$/.test(regional)))throw unavailable();
    const common={cepOrigem:SHIPPING_POLICY.originPostalCode,cepDestino:destination};
    const requests=await Promise.allSettled([
      jsonRequest("/preco/v1/nacional",{method:"POST",headers,body:JSON.stringify({idLote:"01",parametrosProduto:services.map((service,index)=>({...common,coProduto:service.code,nuRequisicao:String(index+1),psObjeto:String(parcel.weightGrams),tpObjeto:"2",comprimento:String(parcel.lengthCm),largura:String(parcel.widthCm),altura:String(parcel.heightCm),...(contract?{nuContrato:contract,nuDR:Number(regional)}:{})}))})},send),
      jsonRequest("/prazo/v1/nacional",{method:"POST",headers,body:JSON.stringify({idLote:"01",parametrosPrazo:services.map((service,index)=>({...common,coProduto:service.code,nuRequisicao:String(index+1)}))})},send),
    ]);
    if(requests[0].status!=="fulfilled"||requests[1].status!=="fulfilled")throw unavailable();
    const parsed=correiosServices(requests[0].value,requests[1].value,services);
    const quotedAt=Date.now(),value:ShippingQuote={provider:"correios",environment:mode,postalCode:destination,originPostalCode:SHIPPING_POLICY.originPostalCode,quantity:items.reduce((sum,item)=>sum+item.quantity,0),parcel,services:parsed,productionMinBusinessDays:SHIPPING_POLICY.productionMinBusinessDays,productionMaxBusinessDays:SHIPPING_POLICY.productionMaxBusinessDays,packagingFeeCents:0,quotedAt:new Date(quotedAt).toISOString(),expiresAt:new Date(quotedAt+300000).toISOString()};
    if(send===fetch){if(quoteCache.size>=200)quoteCache.delete(quoteCache.keys().next().value!);quoteCache.set(key,{expires:quotedAt+300000,value});}
    return value;
  }catch(error){if(error instanceof AccountError)throw error;throw unavailable();}
}
