"use client";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/data/products";
import { track } from "@/lib/analytics";
import CatalogVisual from "./CatalogVisual";
import {BrandMarkPaths} from "./BrandLogo";
import Modal from "./Modal";
import Image from "next/image";
import ProductZoom from "./ProductZoom";
import WishlistButton from "./WishlistButton";
import { Maximize2 } from "lucide-react";

function GalleryStudy({product,view,imageUrl,preload=false,expanded=false,thumbnail=false}:{product:Product;preload?:boolean;expanded?:boolean;thumbnail?:boolean;view:Product["gallery"][number]["view"];imageUrl?:string}){
  if(imageUrl)return <div className="gallery-study"><Image className="product-visual catalog-photo" src={imageUrl} alt={`${product.imageKind === "mockup" ? "Mockup de" : "Imagem de"} ${product.name}`} width={1600} height={2000} draggable={false} preload={preload} loading={expanded ? "eager" : undefined} fetchPriority={expanded ? "high" : undefined} quality={thumbnail ? 75 : 90} unoptimized={expanded} sizes={expanded ? "100vw" : thumbnail ? "96px" : "(max-width: 767px) 100vw, 50vw"}/></div>;
  if(view==="macro")return <div className="gallery-macro"><svg viewBox="0 0 240 180" aria-hidden="true"><defs><pattern id={`weave-${product.id}`} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0H5M0 0V5" stroke="#d6d1c4" strokeWidth=".5"/></pattern></defs><rect width="240" height="180" fill={`url(#weave-${product.id})`}/><g transform="translate(24 33) scale(1.45)"><BrandMarkPaths primary="#111111" accent="#FF4D00"/></g></svg><span>{product.finish}</span></div>;
  return <div className={`gallery-study study-${view}`}>{view==="fit"&&<svg className="fit-silhouette" viewBox="0 0 440 600" aria-hidden="true"><circle cx="220" cy="60" r="32" fill="#d6d1c4"/><path d="M170 102H270L298 310 267 580H223L220 345 217 580H173L142 310Z" fill="#d6d1c4"/></svg>}<CatalogVisual product={product}/>{view==="back"&&<span className="view-disclaimer">Estudo de volume posterior · detalhes a confirmar</span>}</div>;
}
export default function ProductGallery({product:original}:{product:Product}){
  const section = useRef<HTMLElement>(null);
  const [previewSrc,setPreviewSrc] = useState("");
  const visible=original.gallery.filter(photo=>photo.view!=="unboxing");
  const product={...original,gallery:visible.length?visible:[{id:`${original.id}-fallback`,label:"Visualização ilustrativa",view:"front" as const,description:original.name,imageUrl:original.imageUrl}]};
  const [index,setIndex]=useState(0);const [zoom,setZoom]=useState(false);const activeIndex=Math.min(index,product.gallery.length-1);const selected=product.gallery[activeIndex];
  function select(next:number){
    if(zoom)setPreviewSrc(section.current?.querySelectorAll<HTMLImageElement>('.gallery-thumbnails img')[next]?.currentSrc||"");
    setIndex(next);track("view_gallery_photo",{product_id:product.id,photo:product.gallery[next].view,action:"select"});
  }
  useEffect(()=>{
    if(!zoom)return;
    for(const offset of [-1,1]){
      const url=product.gallery[(activeIndex+offset+product.gallery.length)%product.gallery.length].imageUrl;
      if(url){const adjacent=new window.Image();adjacent.fetchPriority="low";adjacent.src=url;}
    }
  },[zoom,activeIndex,product.gallery]);
  const photoLabel = `Foto ${activeIndex + 1} de ${product.gallery.length}`;
  return <section ref={section} className="product-gallery" aria-label={`Galeria de ${product.name}`}>
    <div className="gallery-save"><WishlistButton id={product.id}/></div>
    <button type="button" className="gallery-main" data-track="gallery:zoom"
      onClick={event=>{setPreviewSrc(event.currentTarget.querySelector('img')?.currentSrc||"");setZoom(true);track("view_gallery_photo",{product_id:product.id,photo:selected.view,action:"zoom"});}}
      aria-label={`Ampliar foto ${activeIndex + 1} de ${product.name}`}>
      <GalleryStudy key={selected.id} product={product} view={selected.view} imageUrl={selected.imageUrl} preload/>
      <span className="gallery-image-count">{activeIndex + 1} / {product.gallery.length}</span>
      <span className="gallery-expand"><Maximize2 size={17}/>Ampliar</span>
    </button>
    <div className="gallery-thumbnails" aria-label="Escolher foto">
      {product.gallery.map((photo,i)=><button type="button" key={photo.id}
        aria-label={`Ver foto ${i + 1} de ${product.gallery.length}`} aria-pressed={activeIndex===i}
        onClick={()=>select(i)} data-track={`gallery:${photo.view}`}>
        <GalleryStudy product={product} view={photo.view} imageUrl={photo.imageUrl} thumbnail/>
      </button>)}
    </div>
    <p className="store-note">{product.imageUrl?(product.imageKind === "mockup" ? "Imagens ilustrativas. Cores e proporções podem variar na peça real." : "Consulte as medidas e a disponibilidade antes da reserva."):"Visualização ilustrativa. Detalhes finais disponíveis no atendimento."}</p>
    {zoom&&<Modal title="Fotos do produto" onClose={()=>setZoom(false)} className="gallery-zoom" initialFocusSelector=".product-zoom-viewport">
      <ProductZoom key={selected.id} label={`${product.name} — ${photoLabel}`} previewSrc={previewSrc} index={activeIndex} count={product.gallery.length}
        onSelect={select}
        onPrevious={()=>select((activeIndex+product.gallery.length-1)%product.gallery.length)}
        onNext={()=>select((activeIndex+1)%product.gallery.length)}>
        <GalleryStudy product={product} view={selected.view} imageUrl={selected.imageUrl} expanded/>
      </ProductZoom>
    </Modal>}
  </section>;
}
