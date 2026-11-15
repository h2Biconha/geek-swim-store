import type { Metadata } from "next";
import PixPayment from "@/components/PixPayment";
import {Suspense} from "react";
export const metadata: Metadata = {title:"Pagar com Pix — GEEK SWIM",robots:{index:false,follow:false}};
async function Payment({params}:{params:Promise<{reserva?:string}>}){const {reserva}=await params;return <PixPayment key={typeof reserva==="string"?reserva:"generic"} reservationId={typeof reserva==="string"?reserva:undefined}/>;}
export default function PixPage({searchParams}:{searchParams:Promise<{reserva?:string}>}){return <main id="conteudo" className="section-wrap pix-page"><Suspense fallback={<p>Carregando sua reserva…</p>}><Payment params={searchParams}/></Suspense></main>;}
