"use client";
import { useRef,useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { lookupCEP,maskCEP } from "@/lib/customer";
import { track } from "@/lib/analytics";
export default function ShippingCalculator({source="product"}:{source?:string}){
  const {profile}=useAuth();const {postalCode,setPostalCode}=useCart();
  const [cep,setCEP]=useState(postalCode||profile?.address.cep||"");const [result,setResult]=useState<{city:string;state:string}|null>(null);const [error,setError]=useState("");const [busy,setBusy]=useState(false);
  const version=useRef(0);
  async function calculate(){const current=++version.current;setBusy(true);setError("");setResult(null);try{const address=await lookupCEP(cep);if(current!==version.current)return;setResult(address);setPostalCode(address.cep);track("calculate_shipping",{source,status:"success",region:address.state});}catch(error){if(current===version.current)setError(error instanceof Error?error.message:"Consulta indisponível.");}finally{if(current===version.current)setBusy(false);}}
  return <div className="shipping-calculator"><label>CEP de entrega<input inputMode="numeric" autoComplete="postal-code" value={cep} onChange={event=>{setCEP(maskCEP(event.target.value));setPostalCode(maskCEP(event.target.value));setResult(null);setError("");version.current++;setBusy(false);}} placeholder="00000-000"/></label><button type="button" className="button button-outline" disabled={busy||cep.replace(/\D/g,"").length!==8} onClick={calculate} data-track="shipping:calculate">{busy?"Consultando...":"Consultar CEP"}</button>{error&&<p role="alert">{error}</p>}{result&&<div className="shipping-result" role="status"><b>{result.city} / {result.state}</b><div><span>Expresso</span><span>2–5 dias úteis*</span></div><div><span>Padrão</span><span>5–10 dias úteis*</span></div><p>*Simulação ilustrativa de trânsito após o despacho. Produção, disponibilidade, prazo real e frete são confirmados pela equipe. ViaCEP valida o endereço; não cota transporte.</p></div>}</div>;
}
