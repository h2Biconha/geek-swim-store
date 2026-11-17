export const metadata = { alternates: { canonical: "/" } };
import {ArrowUpRight} from "lucide-react";
import EditorialHeading from "@/components/EditorialHeading";
import Link from "next/link";
import EditorialReveal from "@/components/EditorialReveal";
import SpotlightCard from "@/components/SpotlightCard";
import Hero from "@/components/Hero";
import ProductCard from "@/components/ProductCard";
import ProductVisual from "@/components/ProductVisual";
import BrandLogo from "@/components/BrandLogo";
import { getCatalogProducts } from "@/lib/server/catalog";

const portals = [
  { title:"Masculino", href:"/departamento/masculino", note:"O seu ritmo. A sua presença.", visual:"tee" as const },
  { title:"Feminino", href:"/departamento/feminino", note:"Liberdade em cada proporção.", visual:"overshirt" as const },
  { title:"Essenciais", href:"/colecoes/essenciais", note:"Identidade para todos os dias.", visual:"cap" as const },
  { title:"Infantil", href:"/departamento/infantil", note:"Um novo capítulo em desenvolvimento.", visual:null },
];
export default async function Home() {
  const products = await getCatalogProducts();
  const hasKids=products.some(product=>product.department==="infantil");
  const preferred=["gs-001","gs-016","gs-018"];
  const curated=[...products].sort((a,b)=>((a.featuredRank??1000)-(b.featuredRank??1000)) || (preferred.includes(a.id)?preferred.indexOf(a.id):99)-(preferred.includes(b.id)?preferred.indexOf(b.id):99)).slice(0,3);
  return <main id="conteudo" className="gs-home"><Hero product={products.find(product=>product.featuredRank===1)}/>
    <section className="gs-section section-wrap"><div className="gs-section-heading"><div><span className="gs-label">01 / ENCONTRE SEU UNIVERSO</span><EditorialHeading>Do seu jeito.</EditorialHeading></div><p>Peças unissex. Possibilidades sem roteiro.</p></div><div className={`gs-portals ${hasKids?"":"gs-portals-three"}`}>{portals.filter(portal=>!portal.href.endsWith("infantil")||hasKids).map(portal=><Link className="gs-portal" key={portal.href} href={portal.href} data-track={`home-portal:${portal.href}`}><div className="gs-portal-visual"><span className="gs-portal-index" aria-hidden="true">0{portals.indexOf(portal)+1} / {portal.title.toUpperCase()}</span>{portal.visual?<ProductVisual kind={portal.visual}/>:<div className="gs-infant-mark"><BrandLogo showText={false} size="xl"/><span>{hasKids?"CONHEÇA A COLEÇÃO":"EM DESENVOLVIMENTO"}</span></div>}</div><h3>{portal.title}<ArrowUpRight size={20}/></h3><p>{portal.href.endsWith("infantil")&&hasKids?"Identidade também para os pequenos.":portal.note}</p></Link>)}</div></section>
    <section className="gs-section gs-curation section-wrap"><div className="gs-section-heading"><div><span className="gs-label">02 / SOLAR MODE — PRIMEIRA PEÇA</span><EditorialHeading>Detalhes que ficam.</EditorialHeading></div><Link href="/colecoes/solar-mode" className="text-link" data-track="home:complete-collection">Ver a coleção <ArrowUpRight size={18}/></Link></div><div className="product-grid">{curated.map(product=><ProductCard key={product.id} product={product}/>)}</div></section>
    <EditorialReveal className="section-wrap"><section className="gs-editorials"><article className="gs-brand-story"><SpotlightCard className="gs-editorial-light" theme="light" spotlightColor="#ff4d00" intensity={0.24} borderGlow={0.2} proximity={0} flare={false}><span className="gs-label">A GEEK SWIM</span><BrandLogo showText={false} size="xl"/><h2>Precisão geek.<br/>Fluidez brasileira.</h2><p>Repertório digital, silhuetas livres e identidade própria. Conheça o que nos move.</p><Link href="/nossa-historia" className="text-link" data-track="home:story">Nossa história ↗</Link></SpotlightCard></article></section></EditorialReveal>
    <section className="gs-next section-wrap"><div><span className="gs-label">PRÓXIMO CAPÍTULO / EM DESENVOLVIMENTO</span><h2>O inverno vem<br/>com outra presença.</h2></div><div><p>DROP 02 / INVERNO & ALFAIATARIA PESADA</p><span>Novas texturas e volumes. Mais sobre a próxima edição em breve.</span></div></section>
  </main>;
}
