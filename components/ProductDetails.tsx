"use client";
import {useEffect} from "react";
import {ArrowUpRight} from "lucide-react";
import {productPrice,type Product} from "@/data/products";
import {useCart} from "@/context/CartContext";
import {track} from "@/lib/analytics";
import {productSelectionLabel} from "@/lib/product-selection";
import ShippingCalculator from "./ShippingCalculator";
import SizeGuide from "./SizeGuide";

export default function ProductDetails({product,selection:size,onSelect:setSize,groups}:{product:Product;selection:string;onSelect:(selection:string)=>void;groups?:{color:string;number:string;onColor:(value:string)=>void;onNumber:(value:string)=>void}}){
  const {addItem,setOpen}=useCart();
  const optionLabel=productSelectionLabel(product);
  const sizeAxisLabel=product.visual==="slides"?"Numeração":"Tamanho";
  useEffect(()=>{track("view_product",{product_id:product.id,collection:product.collectionType,fit:product.fit});},[product.id,product.collectionType,product.fit]);
  return <div className="detail-copy purchase-panel minimal-purchase">
    <h1>{product.name}</h1>
    <p className="product-value"><span>{product.visual === "slides" ? "Valor por par" : optionLabel === "Variação" ? "Valor por unidade" : "Valor"}</span><strong>{productPrice(product)}</strong></p>
    {groups?<>
      <fieldset className="visible-size-options" data-option-axis="color"><legend>Cor</legend><div className="visible-size-grid">{product.colorOptions?.map(color=><button type="button" key={color} aria-pressed={groups.color===color} onClick={()=>groups.onColor(color)}>{color}</button>)}</div></fieldset>
      <fieldset className="visible-size-options" data-option-axis="number"><legend>{sizeAxisLabel}</legend><div className="visible-size-grid">{product.sizeOptions?.map(number=><button type="button" key={number} aria-pressed={groups.number===number} onClick={()=>groups.onNumber(number)}>{number}</button>)}</div><span className="size-selection-feedback" role="status">{size?`Selecionado: ${size}`:product.visual==="slides"?"Escolha sua numeração":"Escolha seu tamanho"}</span></fieldset>
    </>:<fieldset data-size-count={product.sizes.length} className={`visible-size-options ${product.sizes.length===1?"single-size":""}`}><legend>{optionLabel === "Variação" ? "Escolha uma versão" : optionLabel}</legend><div className="visible-size-grid">{product.sizes.map(option=><button type="button" key={option} aria-pressed={size===option} data-track={`size:${product.id}:${option}`} onClick={()=>setSize(option)}>{option}</button>)}</div><span className="size-selection-feedback" role="status" aria-atomic="true">{size?`${optionLabel === "Variação" ? "Versão escolhida" : optionLabel}: ${size}`:optionLabel === "Variação" ? "Escolha sua variação" : "Selecione seu tamanho"}</span></fieldset>}
    {optionLabel === "Variação" && <p className="store-note">{product.visual === "slides" ? "Venda por par na cor e numeração selecionadas." : "Venda por unidade da versão selecionada."}</p>}
    <SizeGuide product={product}/>
    <button className="button button-ink purchase-button" disabled={!product.sizes.includes(size) || product.stock === 0} data-track="product:add-cart" onClick={()=>{addItem(product,size);setOpen(true);}}>{product.stock === 0 ? "Indisponível" : "Adicionar à sacola"} <ArrowUpRight size={18}/></button>
    <details className="purchase-shipping"><summary data-track="product:shipping-toggle">Calcular frete <span aria-hidden="true">+</span></summary><ShippingCalculator source="product" productId={product.id}/></details>
  </div>;
}
