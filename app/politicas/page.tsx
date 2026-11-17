import { Suspense } from "react";
import PageIntro from "@/components/PageIntro";
import PoliciesPanel from "@/components/PoliciesPanel";

export const metadata = {
  alternates: { canonical: "/politicas" },
  title: "Políticas da Loja — GEEK SWIM",
  description: "Informações de reservas, entregas, trocas e privacidade da GEEK SWIM.",
};
export default function PoliciesPage() {
  return <main id="conteudo" className="section-wrap policies-page">
    <PageIntro breadcrumbs={[{label:"Políticas da Loja"}]} eyebrow="INFORMAÇÕES DA LOJA / GEEK SWIM" title="Clareza em cada detalhe." description="Reservas, entregas, trocas e privacidade. Encontre aqui as informações para escolher e navegar com tranquilidade."/>
    <Suspense fallback={<p className="policy-loading">Carregando as políticas…</p>}><PoliciesPanel/></Suspense>
  </main>;
}
