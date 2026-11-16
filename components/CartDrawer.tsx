"use client";
import {RESERVATION_ONLY,STRIPE_CHECKOUT} from "@/lib/commerce-mode";
import {productSelectionLabel} from "@/lib/product-selection";
import CartSummary from "./CartSummary";
import {formatMoney} from "@/lib/cart-totals";
import OrderPayment from "./OrderPayment";
import { useCatalog } from "@/context/CatalogContext";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Minus, Plus, ArrowUpRight, ShoppingBag } from "lucide-react";
import Modal from "./Modal";
import CatalogVisual from "./CatalogVisual";
import { useAuth } from "@/context/AuthContext";
import ShippingCalculator from "./ShippingCalculator";
import { useCart } from "@/context/CartContext";
import { productPrice, productEdition, reservationLine, reservationUrl } from "@/data/products";
import { track } from "@/lib/analytics";

export default function CartDrawer({ onClose }: { onClose: () => void }) {
  const products = useCatalog();
  const { items, count, changeQuantity, addItem, postalCode, setPostalCode } = useCart();
  const { profile, loading, addReservation }=useAuth();
  const [saving,setSaving]=useState(false);const [error,setError]=useState("");
  const [delivery,setDelivery]=useState("primary");
  const selectedAddress=delivery==="gift"?profile?.giftAddress:profile?.address;
  const selectionSignature=JSON.stringify(items.map(item=>[item.product.id,item.size,item.quantity,item.product.priceCents??null]));
  const [savedReservation,setSavedReservation]=useState<{id:string;signature:string}|null>(null);
  const reservationId=savedReservation?.signature===selectionSignature?savedReservation.id:"";
  function setReservationId(id:string){setSavedReservation(id?{id,signature:selectionSignature}:null);}
  const suggestions=products.filter(product=>product.stock!==0&&product.category==="acessorios"&&product.sizes.length===1&&!items.some(item=>item.product.id===product.id)).slice(0,2);
  const [step, setStep] = useState<"bag" | "account" | "details" | "review">("bag");
  const [customer, setCustomer] = useState({ name:profile?.name||"", whatsapp:profile?.whatsapp||"", email:profile?.email||"", city:profile?.address.city||"", postalCode:postalCode||profile?.address.cep||"", intent:"Para Mim" });
  function begin() { if(loading)return;if(!profile){setStep("account");return;} setCustomer(previous=>({...previous,postalCode:postalCode||previous.postalCode})); track("begin_checkout", { item_count: count, intent: customer.intent === "Para Presente" ? "gift" : "self" }); setStep("details"); }
  function review(event: FormEvent) { event.preventDefault(); setStep("review"); }
  async function prepare(){setSaving(true);setError("");try{setReservationId(await addReservation({intent:customer.intent,items:items.map(item=>({productId:item.product.id,name:item.product.name,size:item.size,quantity:item.quantity}))}));}catch(error){setError(error instanceof Error?error.message:"Não foi possível salvar a reserva.");}finally{setSaving(false);}}
  const reservation = reservationUrl([
    ...(reservationId?[`Referência da reserva: ${reservationId}`]:[]),
    ...items.map(item => reservationLine(item.product,item.size,item.quantity)),
    `Nome: ${customer.name}`, `WhatsApp: ${customer.whatsapp}`, `E-mail: ${customer.email}`,
    `Cidade: ${customer.city} | CEP: ${customer.postalCode}`, `Pedido: ${customer.intent}`,
    ...(selectedAddress && selectedAddress.cep.replace(/\D/g,"")===customer.postalCode.replace(/\D/g,"") ? [`Endereço: ${selectedAddress.street}, ${selectedAddress.number} ${selectedAddress.complement} — ${selectedAddress.neighborhood}, ${selectedAddress.city}/${selectedAddress.state}`] : []),
  ]);
  return <Modal title="SUA SACOLA / RESERVA ASSISTIDA" onClose={onClose} className="cart-modal">
    <div className="checkout-progress"><span className={step==="bag"?"active":""}>01 · Seleção</span><span className={step==="details"?"active":""}>02 · Seus dados</span><span className={step==="review"?"active":""}>03 · Revisão</span></div>
    <h2>{step==="bag" ? <>SUA PRÓXIMA<br/><span className="accent">VERSÃO.</span></> : step==="account" ? "SEU PERFIL COMEÇA AQUI." : step==="details" ? "VAMOS CUIDAR DE TUDO." : "PRONTO PARA ENVIAR."}</h2>
    {!items.length ? <div className="empty-cart"><ShoppingBag size={40}/><p>Para você ou para alguém especial.</p><Link href="/colecoes/solar-mode" className="button button-orange" data-track="empty-bag:collection" onClick={onClose}>Explorar o Drop 01 ↗</Link><Link href="/presentes" className="text-link" onClick={onClose}>Encontrar um presente ↗</Link></div> : <>
      <CartSummary/>
      {step==="bag" && <><div className="cart-items">{items.map(item => <div className="cart-item" key={item.key}>
        <div className="cart-art"><CatalogVisual product={item.product} sizes="96px"/></div><div className="cart-item-info"><h3>{item.product.name}</h3><p>{productSelectionLabel(item.product)} {item.size} · {productEdition(item.product)}</p><p>{productPrice(item.product)}{item.product.priceCents!=null?" / unidade":""}</p>{item.product.priceCents!=null&&<p className="cart-line-total">Total deste item: <strong>{formatMoney(item.product.priceCents*item.quantity)}</strong></p>}<div className="quantity"><button data-track="cart:decrease" aria-label={`Diminuir ${item.product.name}`} onClick={()=>changeQuantity(item.key,-1)}><Minus size={14}/></button><span>{item.quantity}</span><button data-track="cart:increase" aria-label={`Aumentar ${item.product.name}`} disabled={item.quantity>=99||(item.product.stock!=null&&items.filter(other=>other.product.id===item.product.id).reduce((sum,other)=>sum+other.quantity,0)>=item.product.stock)} onClick={()=>changeQuantity(item.key,1)}><Plus size={14}/></button></div>
        </div>
      </div>)}</div><details className="cart-extras"><summary>Entrega e sugestões <span aria-hidden="true">+</span></summary><section className="cart-cross-sell"><span className="eyebrow">COMPLETE SUA SELEÇÃO</span>{suggestions.map(product=><div key={product.id}><span>{product.name}</span><button type="button" data-track={`cross-sell:${product.id}`} onClick={()=>{addItem(product,product.sizes[0]);track("cross_sell_add",{product_id:product.id,source:"cart"});}}>+ Adicionar</button></div>)}</section><ShippingCalculator source="cart"/></details><Link href="/checkout" className="button button-orange add-button" data-track="cart:begin-checkout" onClick={()=>{begin();onClose();}}>Finalizar compra <ArrowUpRight size={18}/></Link></>}
      {step==="account"&&<div className="checkout-account-gate"><p>Para fazer sua primeira reserva, é obrigatório criar uma conta. Seu perfil fica salvo no site para as próximas visitas.</p><Link href="/conta?continuar=reserva" className="button button-ink add-button" onClick={onClose} data-track="checkout:required-account">Criar conta ou entrar ↗</Link><p className="store-note">Sua sacola e os tamanhos continuam guardados enquanto você cria sua conta.</p><button className="text-link" onClick={()=>setStep("bag")}>← Voltar à sacola</button></div>}
      {step==="details" && <form className="customer-form" onSubmit={review}>
        {profile?.giftAddress && <label>Endereço salvo<select value={delivery} onChange={event=>{const key=event.target.value;setDelivery(key);const address=key==="gift"?profile.giftAddress:profile.address;if(address){setCustomer(previous=>({...previous,city:address.city,postalCode:address.cep}));setPostalCode(address.cep);}}}><option value="primary">Endereço principal</option><option value="gift">Endereço para presente</option></select></label>}
        <label>Seu nome<input autoComplete="name" required maxLength={100} value={customer.name} onChange={event=>setCustomer({...customer,name:event.target.value})}/></label>
        <label>WhatsApp com DDD<input autoComplete="tel" type="tel" required minLength={10} maxLength={20} pattern="[+0-9 ()-]{10,20}" value={customer.whatsapp} onChange={event=>setCustomer({...customer,whatsapp:event.target.value})}/></label>
        <label>E-mail<input autoComplete="email" type="email" required maxLength={150} value={customer.email} onChange={event=>setCustomer({...customer,email:event.target.value})}/></label>
        <div className="form-columns"><label>Cidade<input autoComplete="address-level2" required maxLength={100} value={customer.city} onChange={event=>setCustomer({...customer,city:event.target.value})}/></label><label>CEP<input autoComplete="postal-code" required inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" maxLength={9} placeholder="00000-000" value={customer.postalCode} onChange={event=>setCustomer({...customer,postalCode:event.target.value})}/></label></div>
        <label>Esta seleção é<select value={customer.intent} onChange={event=>setCustomer({...customer,intent:event.target.value})}><option>Para Mim</option><option>Para Presente</option></select></label>
        <p className="store-note">Seus dados serão enviados à GEEK SWIM pelo WhatsApp somente quando você confirmar o envio. Não entram nos registros de navegação.</p>
        <button className="button button-orange add-button" data-track="checkout:review">Revisar minha reserva ↗</button><button type="button" className="text-link" onClick={()=>setStep("bag")}>← Voltar à seleção</button>
      </form>}
      {step==="review" && <div className="reservation-review"><p><b>{customer.name}</b> · {customer.intent}</p><p>{customer.city} · {customer.postalCode}</p><p>{customer.whatsapp}<br/>{customer.email}</p><ul>{items.map(item=><li key={item.key}><b>{item.quantity} × {item.product.name}</b><span>{productSelectionLabel(item.product)} {item.size} · {item.product.line}</span></li>)}</ul>{reservationId&&!RESERVATION_ONLY&&<OrderPayment key={reservationId} reservationId={reservationId}/>}{reservationId?<a className="button button-orange add-button" data-track="checkout:send-whatsapp" href={reservation} target="_blank" rel="noopener noreferrer">Enviar reserva pelo WhatsApp ↗</a>:<button className="button button-ink add-button" data-track="checkout:save-reservation" disabled={saving} onClick={prepare}>{saving?"Salvando na sua conta...":RESERVATION_ONLY?"Salvar solicitação ↗":STRIPE_CHECKOUT?"Preparar meu pedido ↗":"Finalizar reserva e gerar Pix ↗"}</button>}{error&&<p className="form-error" role="alert">{error}</p>}<p className="store-note">{RESERVATION_ONLY?"Sua solicitação fica salva na conta. Envie a referência pelo WhatsApp para confirmar disponibilidade, frete e prazo. Nenhum pagamento foi cobrado.":STRIPE_CHECKOUT?"Seu pedido fica salvo na conta. O pagamento será liberado após a confirmação de disponibilidade, frete e prazo.":"A reserva fica salva na sua conta e o Pix aparece aqui quando todos os valores estão definidos. O envio da mensagem pelo WhatsApp é opcional. A confirmação do pagamento depende da conferência do recebimento."}</p><button className="text-link" onClick={()=>{setReservationId("");setStep("details");}}>← Editar meus dados</button></div>}
    </>}
  </Modal>;
}
