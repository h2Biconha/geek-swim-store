"use client";
import { useCatalog } from "@/context/CatalogContext";
import { useState } from "react";
import Link from "next/link";

import Modal from "./Modal";
function normalize(value:string){return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();}
export default function SearchModal({onClose}:{onClose:()=>void}){
  const products = useCatalog();
  const [query,setQuery]=useState("");
  const keywords:Record<string,string>={namorado:"namorado",marido:"namorado",ela:"namorada",namorada:"namorada",esposa:"namorada",familia:"familia",presente:"familia",filhos:"filhos",infantil:"filhos"};
  const words=normalize(query).trim().split(/\s+/).filter(Boolean);
  const results=words.length?products.filter(product=>words.every(word=>normalize([product.name,product.finish,product.categoryLabel,product.drop,product.subtitle,...product.giftProfiles].join(" ")).includes(word)||(keywords[word]&&product.giftProfiles.includes(keywords[word] as "namorado"|"namorada"|"filhos"|"familia")))):products.slice(0,4);
  return <Modal title="BUSCAR / GEEK SWIM" onClose={onClose} className="search-modal" initialFocusSelector="input"><h2>Encontre sua próxima peça.</h2><label className="search-input-label">Peça, acabamento ou perfil de presente<input value={query} maxLength={100} onChange={event=>setQuery(event.target.value)} placeholder="Camiseta, bordado, copo..."/></label><p className="micro" role="status">{query?results.length+" RESULTADOS":"SUGESTÕES DA CURADORIA"}</p><div className="search-results">{results.map(product=><Link key={product.id} href={`/produto/${product.slug}`} onClick={onClose} data-track={`search-result:${product.id}`}><span>{product.name}<small>{product.categoryLabel}</small></span><span aria-hidden="true">↗</span></Link>)}</div>{!results.length&&<p>Nenhuma peça encontrada. <Link href="/presentes" onClick={onClose}>Explore o Guia de Presentes</Link> ou consulte a Nova em Atendimento.</p>}</Modal>;
}
