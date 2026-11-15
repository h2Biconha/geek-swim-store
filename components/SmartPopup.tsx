"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { BRAND_WHATSAPP } from "@/data/products";
import { track } from "@/lib/analytics";
import Modal from "./Modal";

function seen(key:string) { try{return sessionStorage.getItem(key)==="1";}catch{return false;} }
function remember(key:string) {try{sessionStorage.setItem(key,"1");}catch{}}
export default function SmartPopup() {
  const { count, open:cartOpen, setOpen:setCartOpen }=useCart();
  const [popup,setPopup]=useState<"welcome"|"exit"|null>(null);
  const [intent,setIntent]=useState("Para mim");
  const active=useRef(false);
  const started=useRef(0);
  useEffect(()=>{
    started.current=Date.now();
    function show(kind:"welcome"|"exit") {
      if(location.pathname==="/conta"||active.current||document.querySelector("dialog[open]")||seen("gs_popup_"+kind))return;
      remember("gs_popup_"+kind);active.current=true;setPopup(kind);track("popup_interaction",{popup:kind,action:"view"});
    }
    const timer=setTimeout(()=>show("welcome"),15000);
    function exit(event:MouseEvent) {if(event.relatedTarget===null&&event.clientY<=0&&Date.now()-started.current>8000)show("exit");}
    document.addEventListener("mouseout",exit);
    return()=>{clearTimeout(timer);document.removeEventListener("mouseout",exit);};
  },[]);
  function close(action="dismiss") {track("popup_interaction",{popup:popup||"unknown",action});active.current=false;setPopup(null);}
  const vip=`https://wa.me/${BRAND_WHATSAPP}?text=${encodeURIComponent(`Olá, GEEK SWIM! Quero entrar na Lista VIP do Drop 01: SOLAR MODE. Meu interesse: ${intent}.`)}`;
  if(!popup||cartOpen)return null;
  return <Modal title={popup==="welcome"?"UM CONVITE PARA PERTENCER":"ANTES DE IR / GEEK SWIM"} onClose={()=>close()} className="smart-popup">
    <span className="eyebrow accent">SOLAR MODE / DROP 01</span>
    <h2>{popup==="welcome"?"Seu próximo capítulo começa aqui.":count?"Sua seleção merece esse encontro.":"Um presente que fica na memória."}</h2>
    {popup==="welcome"?<><p>Entre na Lista VIP para conhecer as novidades da edição e escolher com calma, para você ou para quem você ama.</p><fieldset className="intent-options"><legend>O que trouxe você até aqui?</legend>{["Para mim","Para presente de Natal / Verão"].map(option=><label key={option}><input type="radio" name="vip-intent" checked={intent===option} onChange={()=>{setIntent(option);track("popup_interaction",{popup:"welcome",action:"select_intent",intent:option});}}/>{option}</label>)}</fieldset><a className="button button-orange add-button" href={vip} target="_blank" rel="noopener noreferrer" data-track="vip:whatsapp" onClick={()=>close("vip_whatsapp")}>Entrar na Lista VIP via WhatsApp ↗</a><p className="store-note">Confirme sua inscrição com a equipe no WhatsApp.</p></>:<><p>{count?`Você tem ${count} ${count===1?"peça escolhida":"peças escolhidas"}. Revise sua seleção para continuar.`:"Não precisa entender de games ou de modelagens para acertar. Nosso guia e Nova ajudam você a escolher."}</p>{count?<button className="button button-orange add-button" data-track="exit:return-cart" onClick={()=>{close("return_cart");setCartOpen(true);}}>Rever minha sacola ↗</button>:<Link href="/presentes" className="button button-orange add-button" data-track="exit:gift-guide" onClick={()=>close("gift_guide")}>Conhecer o Guia de Presentes ↗</Link>}</>}
    <button className="text-link popup-dismiss" onClick={()=>close()}>Continuar explorando</button>
  </Modal>;
}
