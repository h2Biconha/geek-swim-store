import type { Product } from "@/data/products";
import { productEdition } from "@/data/products";
import BrandLogo from "./BrandLogo";

export default function AuthenticitySeal({ product }: { product: Product }) {
  const isDrop = product.collectionType === "drop";
  return (
    <div className={`authenticity-seal ${isDrop ? "" : "permanent-seal"}`}>
      <BrandLogo variant="light" showText={false} size="lg"/>
      <div><span className="micro">GEEK SWIM / AUTENTICIDADE</span>
        <p>{isDrop ? `${product.collectionSlug === "solar-mode" ? "SOLAR MODE" : "SOLAR MODE"} · ITEM ${product.catalogNumber}` : "ESSENCIAIS / ACERVO PERMANENTE"}</p>
        <span className="micro">{isDrop ? `${product.collectionSlug === "solar-mode" ? "EDIÇÃO" : "TAG NUMERADA"} / ${productEdition(product)}` : "LINHA CONTÍNUA / DISPONÍVEL O ANO INTEIRO"}</span>
      </div>
    </div>
  );
}
