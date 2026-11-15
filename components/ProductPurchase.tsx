"use client";
import {useState} from "react";
import type {Product} from "@/data/products";
import {collectionTitle} from "@/data/collections";
import {useCatalog} from "@/context/CatalogContext";
import {productForSelection} from "@/lib/product-selection";
import Breadcrumbs from "./Breadcrumbs";
import ProductDetails from "./ProductDetails";
import ProductGallery from "./ProductGallery";

export default function ProductPurchase({product: initialProduct}: {product: Product}) {
  const catalog = useCatalog();
  const product = catalog.find(item => item.id === initialProduct.id) || {...initialProduct, stock: 0};
  const [choice, setChoice] = useState(product.selectionLabel === "Variação" || product.sizes.length === 1 ? product.sizes[0] : "");
  const [colorChoice,setColorChoice]=useState(product.colorOptions?.[0]||"");
  const [numberChoice,setNumberChoice]=useState("");
  const grouped=Boolean(product.colorOptions?.length&&product.sizeOptions?.length);
  const color=product.colorOptions?.includes(colorChoice)?colorChoice:product.colorOptions?.[0]||"";
  const number=product.sizeOptions?.includes(numberChoice)?numberChoice:"";
  const selection = grouped ? (number?`${color} · ${number}`:"") : product.sizes.includes(choice) ? choice : product.selectionLabel === "Variação" || product.sizes.length === 1 ? product.sizes[0] : "";
  const selectedProduct = productForSelection(product, selection || color);
  return <div className="maison-product-split">
    <ProductGallery key={`${product.id}:${grouped?color:product.selectionLabel === "Variação" ? selection : ""}`} product={selectedProduct}/>
    <div className="maison-product-panel">
      <Breadcrumbs items={[{label: collectionTitle(product), href: `/colecoes/${product.collectionSlug}`}, {label: product.name}]}/>
      <ProductDetails product={product} selection={selection} onSelect={setChoice} groups={grouped?{color,number,onColor:setColorChoice,onNumber:setNumberChoice}:undefined}/>
    </div>
  </div>;
}
