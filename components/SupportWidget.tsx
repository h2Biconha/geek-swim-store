"use client";
import { useCatalog } from "@/context/CatalogContext";
import { useEffect,useRef,useState,type FormEvent } from "react";
import Link from "next/link";
import { Sparkles,Send } from "lucide-react";

import type { StoreReply } from "@/lib/store-assistant";
import { track } from "@/lib/analytics";
import Modal from "./Modal";

type ChatMessage={id:string;role:"user"|"assistant";text:string;links?:StoreReply["links"]};
const greeting:ChatMessage={id:"welcome",role:"assistant",text:"Oi! Sou a Nova, assistente virtual da GEEK SWIM. Posso ajudar com tamanhos, peças, presentes e informações da loja. O que você quer saber?"};
export function NovaChat(){
  const products = useCatalog();
  const [messages,setMessages]=useState<ChatMessage[]>([greeting]);const [question,setQuestion]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  const request=useRef<AbortController|null>(null);const list=useRef<HTMLDivElement>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{if(list.current)list.current.scrollTop=list.current.scrollHeight;},[messages.length,busy]);
  async function send(text=question){
    const message=text.trim();if(!message||busy)return;
    setQuestion("");setError("");setBusy(true);
    setMessages(previous=>[...previous,{id:crypto.randomUUID(),role:"user",text:message}]);
    request.current=new AbortController();
    const product=products.find(product=>location.pathname===`/produto/${product.slug}`);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,productId:product?.id||""}),signal:request.current.signal});
      const data=await response.json();
      if(!response.ok)throw new Error(typeof data.error==="string"?data.error:"Não consegui responder agora. Tente novamente.");
      if(typeof data.answer!=="string"||!Array.isArray(data.links))throw new Error("Não consegui responder agora.");
      setMessages(previous=>[...previous,{id:crypto.randomUUID(),role:"assistant",text:data.answer,links:data.links.filter((link:{href:string})=>typeof link.href==="string"&&link.href.startsWith("/")&&!link.href.startsWith("//"))}]);
      track("assistant_question",{note_length:message.length,source:data.mode==="openai"?"openai":"site"});
    }catch(error){if(error instanceof Error&&error.name!=="AbortError")setError(error.message);}
    finally{setBusy(false);}
  }
  function submit(event:FormEvent){event.preventDefault();void send();}
  return <div className="nova-chat">
    <div className="nova-identity"><span className="nova-avatar" aria-hidden="true">N<span>✦</span></span><div><h2>Nova</h2><span>Assistente virtual · GEEK SWIM</span></div><span className="nova-status">Só sobre a loja</span></div>
    <div className="nova-messages" ref={list} role="log" aria-live="polite" aria-label="Conversa com a Nova">{messages.map(message=><div className={`nova-message nova-message-${message.role}`} key={message.id}><span className="nova-speaker">{message.role==="assistant"?"Nova":"Você"}</span><p>{message.text}</p>{message.links&&<div className="nova-links">{message.links.map(link=><Link key={link.href} href={link.href} data-track={`nova-link:${link.href}`}>{link.label} ↗</Link>)}</div>}</div>)}{busy&&<p className="nova-thinking" role="status">A Nova está procurando nas informações da loja…</p>}</div>
    <div className="nova-suggestions">{["Como escolher meu tamanho?","O que vem na caixa?","Quero dar um presente"].map(suggestion=><button type="button" key={suggestion} disabled={busy} data-track="nova:quick-question" onClick={()=>void send(suggestion)}>{suggestion}</button>)}</div>
    {error&&<p className="nova-error" role="alert">{error}</p>}
    <form className="nova-form" onSubmit={submit}><label className="sr-only" htmlFor="nova-question">Sua dúvida sobre a GEEK SWIM</label><input id="nova-question" value={question} maxLength={600} onChange={event=>setQuestion(event.target.value)} placeholder="Pergunte sobre a loja…" autoComplete="off"/><button type="submit" disabled={busy||!question.trim()} aria-label="Enviar pergunta" data-track="nova:send"><Send size={17}/></button></form>
    <p className="nova-disclaimer">Informações do site. Sem acesso a senhas, dados privados ou comandos. Não envie CPF ou senhas.</p>
  </div>;
}
export default function SupportWidget(){
  const [open,setOpen]=useState(false);
  return <><button className="support-launcher nova-launcher" data-track="nova:open" aria-label="Conversar com Nova, assistente da GEEK SWIM" onClick={()=>setOpen(true)}><Sparkles size={18}/><span>Fale com a Nova</span></button>{open&&<Modal title="NOVA / ASSISTENTE GEEK SWIM" onClose={()=>setOpen(false)} className="nova-drawer"><NovaChat/></Modal>}</>;
}
