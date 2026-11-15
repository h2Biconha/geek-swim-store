import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

export default function NotFound() {
  return <main id="conteudo" className="section-wrap recovery-page"><BrandLogo showText={false} size="xl"/><span className="eyebrow">404 / FORA DESTE UNIVERSO</span><h1>Vamos encontrar<br/>outro caminho.</h1><p>Esta página não existe ou mudou de endereço. A coleção e a nossa equipe continuam por aqui.</p><div className="recovery-actions"><Link href="/" className="button button-ink">Voltar ao início ↗</Link><Link href="/colecoes/solar-mode" className="text-link">Explorar a coleção ↗</Link></div></main>;
}
