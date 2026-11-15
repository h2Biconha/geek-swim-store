"use client";
import {useCatalog} from "@/context/CatalogContext";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { productEdition, productPrice, type Product } from "@/data/products";
import BrandLogo from "./BrandLogo";
import CatalogVisual from "./CatalogVisual";

export default function ProductCard({ product:initial }: { product: Product }) {
  const catalog=useCatalog();const product=catalog.find(item=>item.id===initial.id);if(!product)return null;
  const isDrop = product.collectionType === "drop";
  return <article className="product-card">
    <Link href={`/produto/${product.slug}`} className="product-card-link" aria-label={`Ver ${product.name}, ${product.categoryLabel}`} data-track={`product:${product.id}`}><div className="product-art">
      <div className="product-code"><b>{product.catalogNumber}</b><BrandLogo showText={false} variant="dark" size="sm"/></div>
      <span className={`product-category line-${product.accent} ${isDrop ? "limited-card-badge" : "continuous-card-badge"}`}><i/>{product.collectionSlug === "solar-mode" ? "SOLAR MODE" : isDrop ? "TIRAGEM LIMITADA" : "LINHA CONTÍNUA"}</span>
      <CatalogVisual product={product}/>
      <span className="product-view">Conhecer a peça ↗</span>
      <span className="product-plus"><ArrowUpRight size={20}/></span>
    </div>
    <div className="product-title"><h3>{product.name}</h3></div>
    <p className="product-subtitle">{product.categoryLabel}</p>
    <div className="product-spec"><span className={isDrop ? "drop-item-label" : "permanent-item-label"}>{productEdition(product)}</span>{product.priceCents != null && <strong className="product-card-price">{productPrice(product)}{product.visual === "slides" ? " / par" : product.selectionLabel === "Variação" ? " / unidade" : ""}</strong>}{product.stock === 0 && <span>Indisponível</span>}</div></Link>
  </article>;
}
