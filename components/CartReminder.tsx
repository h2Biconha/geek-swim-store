"use client";
import { useEffect,useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { track } from "@/lib/analytics";
export default function CartReminder(){const {count,open,setOpen}=useCart();const path=usePathname();const [shown,setShown]=useState(false);
  useEffect(()=>{if(!count||open)return;let last=0;try{last=Number(sessionStorage.getItem("gs_cart_reminder")||0);}catch{}if(Date.now()-last<300000)return;const timer=setTimeout(()=>{if(document.querySelector("dialog[open]"))return;setShown(true);try{sessionStorage.setItem("gs_cart_reminder",String(Date.now()));}catch{}track("cart_reminder_shown",{item_count:count});},9000);return()=>clearTimeout(timer);},[count,open,path]);
  if(!shown||!count||open)return null;return <aside className="cart-reminder" aria-label="Sua seleção está guardada"><button className="reminder-close" aria-label="Dispensar lembrete" onClick={()=>setShown(false)}>×</button><span className="micro">SUA SELEÇÃO ESTÁ GUARDADA</span><p>{count} {count===1?"peça espera":"peças esperam"} pelo seu próximo encontro.</p><button className="text-link" data-track="cart-reminder:open" onClick={()=>{setShown(false);setOpen(true);}}>Abrir minha sacola ↗</button></aside>;
}
