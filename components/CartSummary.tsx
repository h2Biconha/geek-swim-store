"use client";
import {useFreeShipping} from "@/lib/use-checkout-policy";
import {useCart} from "@/context/CartContext";
import {formatMoney} from "@/lib/cart-totals";
export default function CartSummary(){
  const freeShipping=useFreeShipping();
  const {count,subtotalCents,totalCents,unpricedCount}=useCart();
  return <section className="cart-total-summary" aria-label="Resumo de valores da sacola" aria-live="polite" aria-atomic="true"><div><span>{count} {count===1?"item":"itens"} na sacola</span><strong>{totalCents===null?"Total a confirmar":formatMoney(totalCents)}</strong></div><dl><div><dt>{unpricedCount?"Subtotal dos itens com preço":"Subtotal dos produtos"}</dt><dd>{formatMoney(subtotalCents)}</dd></div>{unpricedCount>0&&<div><dt>{unpricedCount} {unpricedCount===1?"item sob consulta":"itens sob consulta"}</dt><dd>A confirmar</dd></div>}<div><dt>Frete</dt><dd>{freeShipping?"Grátis":"A confirmar no atendimento"}</dd></div></dl><p>{unpricedCount?"Itens sob consulta não entram no subtotal. O valor final será confirmado antes de liberar o Pix.":freeShipping?"Frete grátis. O valor acima é o total do pedido e do Pix.":"O frete será somado após sua confirmação. O Pix terá o total dos produtos e do frete."}</p></section>;
}
