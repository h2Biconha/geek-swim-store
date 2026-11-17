"use client";
import {useFreeShipping} from "@/lib/use-checkout-policy";
import {useCart} from "@/context/CartContext";
import {formatMoney} from "@/lib/cart-totals";
export default function CartSummary(){
  const freeShipping=useFreeShipping();
  const {count,subtotalCents,totalCents,unpricedCount,shippingSelection}=useCart();
  const service=shippingSelection?.quote.provider==="fixed"?shippingSelection.quote.services.find(service=>service.code===shippingSelection.serviceCode):undefined;
  const shippingCents=freeShipping?0:service?.priceCents;
  const finalCents=totalCents===null?null:shippingCents===undefined?null:totalCents+shippingCents;
  return <section className="cart-total-summary" aria-label="Resumo de valores da sacola" aria-live="polite" aria-atomic="true"><div><span>{count} {count===1?"item":"itens"} na sacola</span><strong>{finalCents===null?"Total a confirmar":formatMoney(finalCents)}</strong></div><dl><div><dt>{unpricedCount?"Subtotal dos itens com preço":"Subtotal dos produtos"}</dt><dd>{formatMoney(subtotalCents)}</dd></div>{unpricedCount>0&&<div><dt>{unpricedCount} {unpricedCount===1?"item sob consulta":"itens sob consulta"}</dt><dd>A confirmar</dd></div>}<div><dt>Frete{service&&!freeShipping?` ${service.name} para ${shippingSelection?.quote.state}`:""}</dt><dd>{freeShipping?"Grátis":shippingCents===undefined?"Escolha a entrega":formatMoney(shippingCents)}</dd></div></dl><p>{unpricedCount?"Itens sob consulta não entram no subtotal. O valor final será confirmado antes do pagamento.":shippingCents===undefined?"Calcule o frete e escolha a entrega para ver o total.":"O total inclui os produtos e a entrega escolhida."}</p></section>;
}
