import type { Product } from "./products";

export const collectionTitles: Record<Product["collectionSlug"], string> = {
  "solar-mode": "Drop 01 / SOLAR MODE",
  "verao-natal-brasil": "Drop 01 / Verão & Natal Brasil",
  essenciais: "Essenciais / Acervo Permanente",
};

export function collectionTitle(product: Product) {
  return collectionTitles[product.collectionSlug];
}
