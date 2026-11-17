import {Suspense} from "react";
import PageIntro from "@/components/PageIntro";
import AccountPanel from "@/components/AccountPanel";
export const metadata={robots:{index:false,follow:false},title:"Minha Conta — GEEK SWIM"};
async function AccountContent({params}:{params:Promise<{senha?:string}>}){const query=await params;return <AccountPanel key={query.senha||"default"} passwordChanged={query.senha==="alterada"}/>;}
export default function AccountPage({searchParams}:{searchParams:Promise<{senha?:string}>}){return <main id="conteudo" className="section-wrap account-page"><PageIntro breadcrumbs={[{label:"Minha Conta"}]} eyebrow="SEU UNIVERSO / GEEK SWIM" title="Seu próximo capítulo começa aqui." description="Sua conta, suas reservas e seu álbum de peças exclusivas. Tudo reunido em um lugar só."/><Suspense fallback={<p role="status">Verificando sua conta…</p>}><AccountContent params={searchParams}/></Suspense></main>;}
