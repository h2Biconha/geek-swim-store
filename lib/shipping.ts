export const SHIPPING_POLICY={originPostalCode:"08150000",productionMinBusinessDays:5,productionMaxBusinessDays:8,packagingFeeCents:0} as const;
export type ShippingParcel={weightGrams:number;lengthCm:number;widthCm:number;heightCm:number};
export type ShippingService={code:string;name:string;priceCents:number;transitDays:number;homeDelivery:boolean|null;deliveryOnSaturday:boolean};
export type ShippingQuote={provider:"correios"|"fixed";environment:"production"|"homologation";postalCode:string;originPostalCode:string;quantity:number;parcel:ShippingParcel;services:ShippingService[];productionMinBusinessDays:number;productionMaxBusinessDays:number;packagingFeeCents:0;quotedAt:string;expiresAt:string;state?:string;tableVersion?:string};
export type ShippingItem={productId:string;quantity:number};
export type ShippingSelection={quote:ShippingQuote;serviceCode:string;basketKey:string};
export type OrderShipping={provider:"fixed";code:string;name:string;priceCents:number;postalCode:string;state:string;tableVersion:string;transitDays:number};
export function shippingBasketKey(items:ShippingItem[],postalCode:string){
  const quantities=new Map<string,number>();for(const item of items)quantities.set(item.productId,(quantities.get(item.productId)||0)+item.quantity);
  return JSON.stringify({postalCode:postalCode.replace(/\D/g,""),items:[...quantities].sort(([a],[b])=>a.localeCompare(b))});
}
