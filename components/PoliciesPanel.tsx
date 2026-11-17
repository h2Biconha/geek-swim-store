"use client";
import AnalyticsPreference from "./AnalyticsPreference";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { policySections } from "@/data/policies";
import { merchant } from "@/data/merchant";

export default function PoliciesPanel() {
  const params = useSearchParams();
  const section = policySections.find(section => section.id === params.get("secao")) || policySections[0];
  return <div className="policies-layout">
    <nav className="policies-tabs" aria-label="Assuntos das políticas">{policySections.map(item =>
      <Link key={item.id} href={`/politicas?secao=${item.id}`} scroll={false} aria-current={item.id === section.id ? "page" : undefined} data-track={`policy:${item.id}`}>{item.label}<span aria-hidden="true">↗</span></Link>
    )}</nav>
    <section className="policy-content" aria-labelledby="policy-title" key={section.id}>
      <span className="eyebrow">GEEK SWIM / {section.label.toUpperCase()}</span>
      <p>{merchant.legalName} · CNPJ {merchant.cnpj}<br/>{merchant.address}</p>
      <h2 id="policy-title">{section.title}</h2><p className="policy-intro">{section.intro}</p>
      {section.blocks.map((block,index) => <article key={block.title}><span className="policy-number">{String(index+1).padStart(2,"0")}</span><div><h3>{block.title}</h3><p>{block.text}</p></div></article>)}
      {section.id==="privacidade"&&<AnalyticsPreference/>}
      <div className="policy-contact"><p>Precisa de orientação sobre o seu caso?</p><Link href="/atendimento" className="text-link" data-track="policies:support">Ir para Atendimento ↗</Link></div>
    </section>
  </div>;
}
