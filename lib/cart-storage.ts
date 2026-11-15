export type StoredCartItem = {key:string;productId:string;size:string;quantity:number};

/** Browser storage is untrusted and may contain data from older versions. */
export function readCartItems(value:unknown):StoredCartItem[] {
  if(!Array.isArray(value))return [];
  const keys=new Set<string>();
  return value.flatMap((entry:unknown)=>{
    if(!entry||typeof entry!=="object")return [];
    const item=entry as Record<string,unknown>;
    if(typeof item.key!=="string"||!item.key||keys.has(item.key)||typeof item.productId!=="string"||typeof item.size!=="string"||typeof item.quantity!=="number"||!Number.isFinite(item.quantity)||item.quantity<1)return [];
    keys.add(item.key);
    return [{key:item.key,productId:item.productId,size:item.size,quantity:Math.min(99,Math.floor(item.quantity))}];
  }).slice(0,100);
}
