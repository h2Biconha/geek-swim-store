import "server-only";
import type {Product} from "@/data/products";
import type {ShippingParcel} from "@/lib/shipping";
import {AccountError} from "./errors";
export type ParcelItem={product:Pick<Product,"id"|"category"|"visual">;quantity:number};
export function shippingParcel(items:ParcelItem[]):ShippingParcel{
  const count=items.reduce((sum,item)=>sum+item.quantity,0);
  if(!items.length||items.length>100||items.some(item=>!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99))throw new AccountError("Confira a peça e a quantidade.");
  // Hotprint publishes this parcel for up to three T-shirts. The owner explicitly
  // extended the same standard to shorts, glasses and slides on 16/11/2026.
  // One pair of slides is one sale unit. Mixed baskets share a single parcel.
  const standard=items.every(item=>(item.product.category==="camisetas"&&item.product.visual==="tee")||(item.product.category==="bermudas-shorts"&&item.product.visual==="shorts")||(item.product.category==="acessorios"&&["glasses","slides"].includes(item.product.visual)));
  if(count<=3&&standard)return {weightGrams:1000,lengthCm:36,widthCm:26,heightCm:5};
  // An operator can configure a verified parcel for a particular basket, without
  // accepting weight or dimensions sent by the shopper.
  if(process.env.GEEK_SWIM_SHIPPING_PARCEL_RULES){
    let rules:unknown;
    try{rules=JSON.parse(process.env.GEEK_SWIM_SHIPPING_PARCEL_RULES);}catch{throw new AccountError("Configuração de entrega indisponível.",503);}
    if(!Array.isArray(rules)||rules.length>30)throw new AccountError("Configuração de entrega indisponível.",503);
    for(const rule of rules){
      if(!rule||typeof rule!=="object")continue;
      const entry=rule as Record<string,unknown>,ids=entry.productIds;
      if(!Array.isArray(ids)||!ids.every(id=>typeof id==="string")||!Number.isInteger(entry.maxItems)||count>Number(entry.maxItems)||!items.every(item=>ids.includes(item.product.id)))continue;
      const parcel=entry.parcel as ShippingParcel|undefined;
      if(!parcel||![parcel.weightGrams,parcel.lengthCm,parcel.widthCm,parcel.heightCm].every(value=>Number.isInteger(value)&&value>0)||parcel.weightGrams>30000||Math.max(parcel.lengthCm,parcel.widthCm,parcel.heightCm)>100||parcel.lengthCm+parcel.widthCm+parcel.heightCm>200)throw new AccountError("Configuração de embalagem inválida.",503);
      return {...parcel};
    }
  }
  throw new AccountError("A embalagem deste pedido precisa ser confirmada pela equipe para calcular o frete corretamente.",409);
}
