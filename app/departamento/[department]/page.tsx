import { Suspense } from "react";
import Loading from "@/app/loading";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCatalogProducts } from "@/lib/server/catalog";
import PageIntro from "@/components/PageIntro";
import CatalogBrowser from "@/components/CatalogBrowser";
const departments={
  masculino:{title:"Presença no seu próprio ritmo.",description:"Cortes amplos, clássicos versáteis e acessórios de assinatura para todos os momentos. Peças unissex selecionadas para o seu guarda-roupa."},
  feminino:{title:"Liberdade para vestir quem você é.",description:"Volume, conforto e identidade sem regras prontas. Explore nossas peças unissex e escolha a proporção que combina com você."},
  infantil:{title:"Um universo para crescer junto.",description:"A próxima geração também faz parte da nossa história. Nossa linha infantil está em desenvolvimento, com modelagens próprias para essa fase."},
};
export function generateStaticParams(){return Object.keys(departments).map(department=>({department}));}
export async function generateMetadata({params}:{params:Promise<{department:string}>}){const {department}=await params;return {alternates:{canonical:`/departamento/${department}`},title:`${department.charAt(0).toUpperCase()+department.slice(1)} — GEEK SWIM`};}
async function DepartmentPageContent({params}:{params:Promise<{department:string}>}) {
  const {department}=await params;if(!(department in departments))notFound();
  const info=departments[department as keyof typeof departments];
  const products = await getCatalogProducts();
  const selected=products.filter(product=>product.department===department||(department!=="infantil"&&product.department==="unissex"));
  return <main id="conteudo" className="section-wrap department-page"><PageIntro breadcrumbs={[{label:department.charAt(0).toUpperCase()+department.slice(1)}]} eyebrow={`DEPARTAMENTO / ${department.toUpperCase()}`} title={info.title} description={department==="infantil"&&selected.length?"Peças para os pequenos, com identidade e cuidado. Confira as opções disponíveis e seus tamanhos.":info.description}/>
    {department==="infantil"&&selected.length===0&&<div className="infant-notice"><span className="collection-badge continuous-badge">EM DESENVOLVIMENTO</span><p>As peças atuais têm grade adulta. Para presentear crianças, aguarde a coleção infantil ou converse com a equipe sobre uma alternativa adequada.</p><Link className="text-link" href="/atendimento" data-track="infantil:concierge">Conversar com a equipe ↗</Link></div>}
    <CatalogBrowser products={selected} finishFilter/>
  </main>;
}

// URL parameters stream beneath a page boundary so navigation can show feedback immediately.
export default function DepartmentPage(props: { params: Promise<{ department: string }> }) {
  return <Suspense fallback={<Loading/>}><DepartmentPageContent {...props}/></Suspense>;
}
