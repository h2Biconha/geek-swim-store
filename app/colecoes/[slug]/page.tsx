import { permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import Loading from "@/app/loading";
import { notFound } from "next/navigation";
import Collection from "@/components/Collection";
import PageIntro from "@/components/PageIntro";
export function generateStaticParams(){return [{slug:"solar-mode"},{slug:"verao-natal-brasil"},{slug:"essenciais"}];}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return {alternates:{canonical:`/colecoes/${slug}`},title:slug==="solar-mode"?"SOLAR MODE — GEEK SWIM":slug==="essenciais"?"Essenciais — GEEK SWIM":"Drop 01: Verão & Natal Brasil — GEEK SWIM"};}
async function CollectionPageContent({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;if(!["solar-mode","verao-natal-brasil","essenciais"].includes(slug))notFound();
  if(slug === "verao-natal-brasil") permanentRedirect("/colecoes/solar-mode");
  const permanent=slug==="essenciais";
  if(slug === "solar-mode") return <main id="conteudo" className="catalog-page"><div className="section-wrap"><PageIntro breadcrumbs={[{label:"SOLAR MODE"}]} eyebrow="DROP 01 / SOLAR MODE" title="Ative o modo verão." description="Repertório geek, energia tropical e liberdade para vestir do seu jeito. Conheça as peças da SOLAR MODE."/></div><Collection collectionType="drop" collectionSlug="solar-mode"/></main>;
  return <main id="conteudo" className="catalog-page"><div className="section-wrap"><PageIntro breadcrumbs={[{label:permanent?"Essenciais":"Drop 01: Verão & Natal Brasil"}]} eyebrow={permanent?"LINHA CONTÍNUA / PARA TODOS OS DIAS":"DROP 01 / VERÃO & NATAL BRASIL"} title={permanent?"O essencial fica.":"Uma época. Muitas histórias."} description={permanent?"Peças essenciais para vestir sua identidade durante todo o ano. Clássicos contemporâneos, feitos para a rotina e para acompanhar quem você é.":"Peças exclusivas para o verão brasileiro e os encontros de fim de ano. Para vestir, celebrar ou transformar em um presente com significado."}/></div><Collection collectionType={permanent?"permanent":"drop"} collectionSlug={permanent?"essenciais":"verao-natal-brasil"}/></main>;
}

// URL parameters stream beneath a page boundary so navigation can show feedback immediately.
export default function CollectionPage(props: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<Loading/>}><CollectionPageContent {...props}/></Suspense>;
}
