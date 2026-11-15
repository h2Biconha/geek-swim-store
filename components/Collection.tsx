import { collectionTitles } from "@/data/collections";
import { type Product, type CollectionType } from "@/data/products";
import { getCatalogProducts } from "@/lib/server/catalog";
import CatalogBrowser from "./CatalogBrowser";

export default async function Collection({ collectionType = "drop", collectionSlug }: { collectionType?: CollectionType; collectionSlug?: Product["collectionSlug"] }) {
  const products = await getCatalogProducts();
  const selected = products.filter(product => collectionSlug ? product.collectionSlug === collectionSlug : product.collectionType === collectionType);
  const count=selected.length;
  const solar = collectionSlug === "solar-mode";
  const isDrop = collectionType === "drop";
  return <section className={`collection section-wrap ${isDrop ? "drop-collection" : "permanent-collection"}`} aria-label={isDrop ? "Peças do Drop 01" : "Peças Essenciais"}>
    <div className="collection-heading"><h2>{collectionSlug ? collectionTitles[collectionSlug] : isDrop ? "Drop 01 / SOLAR MODE" : "Essenciais / Acervo Permanente"}</h2><span className={`collection-badge ${isDrop ? "limited-badge" : "continuous-badge"}`}>{`${count} ${count===1?"PEÇA":"PEÇAS"} / ${solar?"EDIÇÃO SOLAR MODE":isDrop?"TIRAGEM LIMITADA":"LINHA CONTÍNUA"}`}</span></div>
    <CatalogBrowser products={selected}/>
  </section>;
}
