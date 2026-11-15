"use client";
import { useId,useState } from "react";
import Link from "next/link";
import type { Product, GiftProfile } from "@/data/products";
import { track } from "@/lib/analytics";
import ProductCard from "./ProductCard";

export const giftProfiles: { id: GiftProfile; label: string }[] = [
  { id: "namorado", label: "Para o Namorado / Marido" }, { id: "namorada", label: "Para Ela (Feminino)" },
  { id: "filhos", label: "Para os Filhos (Infantil)" }, { id: "familia", label: "Para Amigo Secreto / Família" },
];
export default function CatalogBrowser({ products, giftMode = false, finishFilter = false }: { products: Product[]; giftMode?: boolean; finishFilter?: boolean }) {
  const [category, setCategory] = useState("Todos");
  const [finish, setFinish] = useState("Todos");
  const [profile, setProfile] = useState<GiftProfile | "todos">("todos");
  const resultsId=useId();const active=category!=="Todos"||finish!=="Todos"||profile!=="todos";
  function clearFilters(){setCategory("Todos");setFinish("Todos");setProfile("todos");track("click_element",{element:"catalog:clear-filters"});}
  const base = products.filter(product => profile === "todos" || product.giftProfiles.includes(profile));
  const categories = ["Todos", ...new Set(base.map(product => product.categoryLabel))];
  const available=base.filter(product=>finish==="Todos"||product.finish.toLowerCase().includes(finish.toLowerCase()));
  const filtered = available.filter(product => category === "Todos" || product.categoryLabel === category);
  return <div className="catalog-browser">
    {giftMode && <div className="gift-profile-tabs" aria-label="Para quem é o presente?">
      <button aria-pressed={profile === "todos"} data-track="gift-profile:todos" onClick={() => { setProfile("todos"); setCategory("Todos"); setFinish("Todos"); track("select_gift_profile", { profile: "todos" }); }}>Todos os presentes</button>
      {giftProfiles.map(option => <button key={option.id} aria-pressed={profile === option.id} data-track={`gift-profile:${option.id}`} onClick={() => { setProfile(option.id); setCategory("Todos"); setFinish("Todos"); track("select_gift_profile", { profile: option.id }); }}>{option.label}</button>)}
    </div>}
    <div className="collection-toolbar">
      <div className="filter-tabs" aria-label="Filtrar por tipo de peça">{categories.map(option => <button key={option} aria-pressed={category === option} aria-controls={resultsId} data-track={`filter-category:${option}`} onClick={() => setCategory(option)}>{option}<span>{option === "Todos" ? available.length : available.filter(product => product.categoryLabel === option).length}</span></button>)}</div>
      {finishFilter && <label className="finish-filter">Acabamento<select value={finish} data-track="filter-finish" onChange={event => { setFinish(event.target.value); track("click_element", { element: `finish:${event.target.value}` }); }}><option>Todos</option><option>Bordado</option><option>DTF</option><option>DTG</option><option>Laser</option></select></label>}
      {active&&<button type="button" className="clear-filters" onClick={clearFilters} data-track="catalog:clear-filters">Limpar filtros <span aria-hidden="true">×</span></button>}
      <span className="micro" role="status" aria-atomic="true">{filtered.length} {filtered.length===1?"PEÇA":"PEÇAS"}</span>
    </div>
    <div id={resultsId} className="catalog-results" key={`${category}:${finish}:${profile}`}>{filtered.length ? <div className="product-grid">{filtered.map(product => <ProductCard key={product.id} product={product}/>)}</div> : <div className="catalog-empty"><span className="eyebrow">UM NOVO CAPÍTULO A CAMINHO</span><h3>{profile === "filhos" ? "A linha infantil está em desenvolvimento." : "Nenhuma peça nesta seleção."}</h3><p>{profile === "filhos" ? "Ainda não temos modelagens infantis neste catálogo. Nossa equipe ajuda a encontrar uma alternativa para presentear a família." : "Limpe os filtros acima ou experimente outro tipo de peça ou acabamento."}</p><Link className="button button-outline" href="/atendimento" data-track="empty-catalog:support">Pedir ajuda para escolher ↗</Link></div>}</div>
  </div>;
}
