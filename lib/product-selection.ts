import type {Product} from "@/data/products";

export function productSelectionLabel(product: Pick<Product, "selectionLabel">) {
  return product.selectionLabel || "Tamanho";
}

/** Options share a price and stock pool; each can have its own catalog photos. */
export function galleryForSelection(product: Product, selection: string) {
  if (product.selectionLabel !== "Variação") return product.gallery;
  const color=product.colorOptions?.find(color=>selection===color||selection.startsWith(`${color} · `));
  return product.gallery.filter(photo => !photo.variant || photo.variant === (color||selection));
}

export function productForSelection(product: Product, selection: string): Product {
  if (product.selectionLabel !== "Variação" || (!product.sizes.includes(selection)&&!product.colorOptions?.includes(selection))) return product;
  const gallery = galleryForSelection(product, selection);
  return {...product, gallery, imageUrl: gallery.find(photo => photo.imageUrl)?.imageUrl};
}
