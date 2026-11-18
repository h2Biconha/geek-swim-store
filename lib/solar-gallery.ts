import type { Product } from "@/data/products";
import galleries from "@/data/solar-gallery.json" with { type: "json" };

/** Curated product-only views; originals remain available in the archive. */
export function solarGallery<T extends Product>(product: T): T {
  const photos = galleries[product.slug as keyof typeof galleries];
  if (!photos) return product;
  const backFirst = /summer-break|kawaii-heat|jungle-heat/.test(product.slug);
  const gallery = photos.map(photo => ({
    ...product.gallery[photo.index],
    id: `${product.id}-studio-${photo.index}`,
    label: photo.label,
    description: photo.label,
    view: photo.view as Product["gallery"][number]["view"],
    imageUrl: photo.imageUrl,
  })).sort((a, b) => backFirst ? Number(b.view === "back") - Number(a.view === "back") : 0);
  return { ...product, gallery, imageUrl: gallery[0].imageUrl };
}
