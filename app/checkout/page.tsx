import type {Metadata} from "next";
import Checkout from "@/components/Checkout";
import "./checkout.css";
export const metadata:Metadata={title:"Finalizar compra — GEEK SWIM",robots:{index:false,follow:false}};
export default function CheckoutPage(){return <main id="conteudo" className="section-wrap checkout-page"><Checkout/></main>;}
