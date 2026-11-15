"use client";
import { useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";

const query="(min-width: 768px)";
function subscribe(callback:()=>void) { const media=window.matchMedia(query); media.addEventListener("change",callback); return ()=>media.removeEventListener("change",callback); }
function snapshot() { return window.matchMedia(query).matches; }

export default function FooterGroup({title,links}:{title:string;links:string[][]}) {
  const wide=useSyncExternalStore(subscribe,snapshot,()=>true);
  const [expanded,setExpanded]=useState(false);
  const id=useId();
  const visible=wide||expanded;
  return <nav className="site-footer-column" aria-label={`Rodapé / ${title}`}><h2>{wide?<span className="footer-group-title">{title}</span>:<button type="button" aria-expanded={visible} aria-controls={id} onClick={()=>setExpanded(value=>!value)}>{title}<span aria-hidden="true">{visible?"−":"+"}</span></button>}</h2><ul id={id} hidden={!visible}>{links.map(([href,label])=><li key={href}><Link href={href} data-track={`footer:${href}`}>{label}</Link></li>)}</ul></nav>;
}
