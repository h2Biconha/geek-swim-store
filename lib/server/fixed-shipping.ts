import "server-only";
import table from "@/data/shipping-rates.json" with {type:"json"};
import {SHIPPING_POLICY,type ShippingQuote,type OrderShipping} from "@/lib/shipping";
import {shippingParcel,type ParcelItem} from "./shipping-parcel";
import {AccountError} from "./errors";

const postalCache=new Map<string,{state:string;expires:number}>();
const unavailable=()=>new AccountError("Não foi possível conferir o CEP. Tente novamente ou fale com o atendimento.",503);
export async function postalState(postalCode:string,send:typeof fetch=fetch){
  const cached=postalCache.get(postalCode);if(send===fetch&&cached&&cached.expires>Date.now())return cached.state;
  try{
    const response=await send("https://viacep.com.br/ws/"+postalCode+"/json/",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw unavailable();
    const text=await response.text();if(text.length>32768)throw unavailable();
    const data=JSON.parse(text);
    if(data?.erro||!data||typeof data.uf!=="string"||!Object.hasOwn(table.rates,data.uf)||typeof data.cep!=="string"||data.cep.replace(/\D/g,"")!==postalCode)throw new AccountError("CEP não encontrado. Confira os números.");
    if(send===fetch){if(postalCache.size>=500)postalCache.delete(postalCache.keys().next().value!);postalCache.set(postalCode,{state:data.uf,expires:Date.now()+3600000});}
    return data.uf as keyof typeof table.rates;
  }catch(error){if(error instanceof AccountError)throw error;throw unavailable();}
}
export async function quoteFixedShipping(items:ParcelItem[],postalCode:unknown,send:typeof fetch=fetch):Promise<ShippingQuote>{
  if(typeof postalCode!=="string"||!/^\d{5}-?\d{3}$/.test(postalCode.trim())||/^0+$/.test(postalCode.replace(/\D/g,"")))throw new AccountError("Informe um CEP válido com oito dígitos.");
  const parcel=shippingParcel(items),digits=postalCode.replace(/\D/g,"");
  if(parcel.weightGrams!==table.parcel.weightGrams||parcel.lengthCm!==table.parcel.lengthCm||parcel.widthCm!==table.parcel.widthCm||parcel.heightCm!==table.parcel.heightCm||items.reduce((sum,item)=>sum+item.quantity,0)>table.maxItems)throw new AccountError("O frete deste volume precisa ser confirmado pela equipe.",409);
  const state=await postalState(digits,send),rates=table.rates[state as keyof typeof table.rates];
  if(!rates)throw new AccountError("Frete não disponível para este destino.",409);
  const now=Date.now();
  return {provider:"fixed",environment:"production",postalCode:digits,originPostalCode:SHIPPING_POLICY.originPostalCode,state,tableVersion:table.version,quantity:items.reduce((sum,item)=>sum+item.quantity,0),parcel,services:(["PAC","SEDEX"] as const).map(code=>({code,name:code,priceCents:rates[code].priceCents,transitDays:rates[code].transitDays,homeDelivery:null,deliveryOnSaturday:false})),productionMinBusinessDays:SHIPPING_POLICY.productionMinBusinessDays,productionMaxBusinessDays:SHIPPING_POLICY.productionMaxBusinessDays,packagingFeeCents:0,quotedAt:new Date(now).toISOString(),expiresAt:new Date(now+900000).toISOString()};
}
export async function prepareFixedOrderShipping(items:ParcelItem[],address:unknown,code:unknown,version:unknown,price:unknown,send:typeof fetch=fetch):Promise<OrderShipping>{
  if(!address||typeof address!=="object"||!("cep"in address)||!("state"in address))throw new AccountError("Confirme o endereço de entrega.");
  const quote=await quoteFixedShipping(items,address.cep,send);
  if(address.state!==quote.state)throw new AccountError("O estado não corresponde ao CEP de entrega.");
  const service=quote.services.find(service=>service.code===code);
  if(!service||version!==quote.tableVersion||price!==service.priceCents)throw new AccountError("O frete mudou. Calcule novamente e escolha a entrega.",409);
  return {provider:"fixed",code:service.code,name:service.name,priceCents:service.priceCents,postalCode:quote.postalCode,state:quote.state!,tableVersion:quote.tableVersion!,transitDays:service.transitDays};
}
