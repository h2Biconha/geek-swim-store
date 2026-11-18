import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { productPrice } from "@/data/products";

export default function Hero({ product }: { product?: Product }) {
  const href = product ? `/produto/${product.slug}` : "/colecoes/solar-mode";
  const back = product?.gallery.find(image => image.view === "back")?.imageUrl || product?.imageUrl;
  const front = product?.gallery.find(image => image.view === "front")?.imageUrl;
  return <section className="solar-hero section-wrap" aria-labelledby="campaign-title">
    <div className="solar-hero-copy">
      <span className="gs-label"><i/> DROP 01 — SOLAR MODE</span>
      <p className="solar-hero-kicker">SUMMER BREAK / GEEK SWIM</p>
      <h1 id="campaign-title">Seu universo.<br/><em>Em edição limitada.</em></h1>
      <p className="solar-hero-description">Estilo gamer, conforto e materiais premium. SOLAR MODE: apenas 10 unidades criadas de cada peça.</p>
      <div className="solar-hero-purchase"><span>OVERSIZED / LARANJA</span>{product && <strong>{productPrice(product)}</strong>}</div>
      <div className="solar-hero-actions"><Link href={href} className="button button-ink" data-track="hero:summer-break">Conhecer Summer Break <span aria-hidden="true">↗</span></Link><Link href="/colecoes/solar-mode" className="text-link">Explorar o Drop 01 ↗</Link></div>
      <div className="solar-hero-footer"><span>01 / A PRIMEIRA PEÇA</span><span>SEU REPERTÓRIO. SUA PRESENÇA.</span></div>
    </div>
    <div className="solar-hero-editorial">
      <div className="solar-hero-art"><span className="solar-hero-watermark" aria-hidden="true">SUMMER<br/>BREAK</span><span className="solar-hero-index" aria-hidden="true">GS / 01</span>
        {back && <Link href={href} className="solar-hero-main-image" aria-label="Conhecer a camiseta Summer Break"><Image src={back} alt="Camiseta oversized laranja Summer Break, estampa nas costas" width={1000} height={1358} sizes="(max-width: 700px) 85vw, 43vw" preload/></Link>}
        {front && <Link href={href} className="solar-hero-front-image" aria-label="Ver assinatura no peito"><Image src={front} alt="Frente da camiseta com assinatura no peito esquerdo" width={1000} height={1358} sizes="(max-width: 700px) 28vw, 15vw"/><span>A ASSINATURA ↗</span></Link>}
      </div>
      <div className="solar-hero-caption"><span>VERÃO JAPONÊS. ENERGIA GEEK.</span><span>VISUALIZAÇÃO DA PEÇA</span></div>
    </div>
  </section>;
}
