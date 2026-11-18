import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { productPrice } from "@/data/products";

export default function Hero({ product }: { product?: Product }) {
  const href = product ? `/produto/${product.slug}` : "/colecoes/solar-mode";
  const back = product?.gallery.find(image => image.view === "back")?.imageUrl || product?.imageUrl;
  return <section className="solar-hero solar-hero-premium section-wrap" aria-labelledby="campaign-title">
    <div className="solar-hero-copy">
      <span className="gs-label"><i/> DROP 01 — SOLAR MODE</span>
      <p className="solar-hero-kicker">CULTURA GAMER. PRESENÇA PREMIUM.</p>
      <h1 id="campaign-title">Seu estilo.<br/><em>Fora do comum.</em></h1>
      <p className="solar-hero-description">Referências que você reconhece. Qualidade que você sente. Conheça SOLAR MODE: apenas 10 unidades produzidas de cada peça.</p>
      <div className="solar-hero-purchase"><span>SUMMER BREAK / OVERSIZED</span>{product && <strong>{productPrice(product)}</strong>}</div>
      <div className="solar-hero-actions"><Link href={href} className="button button-ink" data-track="hero:summer-break">Conhecer Summer Break <span aria-hidden="true">↗</span></Link><Link href="/colecoes/solar-mode" className="text-link">Explorar o Drop 01 ↗</Link></div>
      <div className="solar-hero-footer"><span>10 UNIDADES POR PEÇA</span><span>EDIÇÃO LIMITADA / SOLAR MODE</span></div>
    </div>
    <div className="solar-hero-editorial">
      <div className="solar-hero-art"><span className="solar-hero-watermark" aria-hidden="true">SOLAR<br/>MODE</span><span className="solar-hero-index" aria-hidden="true">GS / 01</span>
        {back && <Link href={href} className="solar-hero-main-image" aria-label="Conhecer a camiseta Summer Break"><Image src={back} alt="Camiseta oversized laranja Summer Break, estampa nas costas" width={1000} height={1358} sizes="(max-width: 700px) 85vw, 43vw" preload/></Link>}
      </div>
      <div className="solar-hero-caption"><span>SUMMER BREAK / ESTAMPA NAS COSTAS</span><span>VISUALIZAÇÃO DA PEÇA</span></div>
    </div>
  </section>;
}
