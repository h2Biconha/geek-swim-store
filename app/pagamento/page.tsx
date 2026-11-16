import type {Metadata} from "next";
import {Suspense} from "react";
import OrderPayment from "@/components/OrderPayment";
export const metadata:Metadata={title:"Pagamento — GEEK SWIM",robots:{index:false,follow:false}};
async function Payment({params}:{params:Promise<{reserva?:string}>}){const {reserva}=await params;return typeof reserva==="string"&&/^GS-[A-F0-9]{8}$/.test(reserva)?<OrderPayment reservationId={reserva}/>:<p>Acesse seus pedidos na conta para continuar o pagamento.</p>;}
export default function PaymentPage({searchParams}:{searchParams:Promise<{reserva?:string}>}){return <main id="conteudo" className="section-wrap pix-page"><Suspense fallback={<p>Conferindo seu pedido…</p>}><Payment params={searchParams}/></Suspense></main>;}
