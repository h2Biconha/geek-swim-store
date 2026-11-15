export const formatMoney = (cents: number) => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(cents/100);
export function cartTotals(items:readonly {quantity:number;product:{priceCents?:number|null}}[]) {
  let subtotalCents=0,unpricedCount=0,count=0;
  for(const item of items){
    const quantity=Number.isSafeInteger(item.quantity)&&item.quantity>0?item.quantity:0;
    count+=quantity;
    if(item.product.priceCents==null||!Number.isSafeInteger(item.product.priceCents)||item.product.priceCents<0)unpricedCount+=quantity;
    else subtotalCents+=item.product.priceCents*quantity;
  }
  return {count,subtotalCents,unpricedCount,totalCents:unpricedCount?null:subtotalCents};
}
