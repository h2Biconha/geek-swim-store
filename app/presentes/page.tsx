import { getCatalogProducts } from "@/lib/server/catalog";
import PageIntro from "@/components/PageIntro";
import CatalogBrowser from "@/components/CatalogBrowser";
export const metadata={alternates:{canonical:"/presentes"},title:"Presenteie Sem Erro — GEEK SWIM"};
export default async function GiftsPage(){
  const products = await getCatalogProducts();
  const featured=["gs-016","gs-018","gs-021","gs-001"];
  const selected=[...products].sort((a,b)=>(featured.includes(a.id)?featured.indexOf(a.id):99)-(featured.includes(b.id)?featured.indexOf(b.id):99));
  return <main id="conteudo" className="section-wrap gift-page"><PageIntro breadcrumbs={[{label:"Guia de Presentes"}]} eyebrow="GUIA DE PRESENTES / PARA QUEM VOCÊ AMA" title="Presenteie sem erro." description="Você não precisa entender de games ou saber o que é oversized para acertar. Escolha por perfil, descubra o caimento e deixe o restante do cuidado com a gente."/><CatalogBrowser products={selected} giftMode finishFilter/></main>;
}
