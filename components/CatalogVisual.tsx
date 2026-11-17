import { BrandMarkPaths } from "./BrandLogo";
import type { Product } from "@/data/products";
import ProductVisual from "./ProductVisual";
import Image from "next/image";

export default function CatalogVisual({ product, preload = false, sizes = "(max-width: 600px) 45vw, (max-width: 1000px) 40vw, 33vw" }: { product: Product; preload?: boolean; sizes?: string }) {
  if (product.imageUrl) return <Image className="product-visual catalog-photo" src={product.imageUrl} alt={product.name} width={800} height={1000} quality={90} preload={preload} sizes={sizes}/>;
  const kind = product.visual;
  if (["tee", "overshirt", "trousers", "cap", "bottle", "tote"].includes(kind)) {
    return <ProductVisual kind={kind}/>;
  }
  return (
    <svg className="product-visual" viewBox="0 0 440 480" fill="none" aria-hidden="true">
      <ellipse cx="220" cy="423" rx="125" ry="12" fill="#111" opacity=".08"/>
      <g fill="#29292b" stroke="#65645e" strokeWidth="1.5" strokeLinejoin="round">
        {kind === "tank" && <><path d="M160 95H188Q220 136 252 95H280L293 171 310 390Q220 409 130 390L147 171Z"/><path d="M160 95Q177 165 147 171M280 95Q263 165 293 171" strokeWidth="5"/><g transform="translate(247 184) scale(.24)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g></>}
        {kind === "shorts" && <><path d="M139 115H301L328 326 238 337 220 215 202 337 112 326Z"/><path d="M138 140H302M204 125V190M234 125V190"/><g transform="translate(260 289) scale(.25)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g></>}
        {(kind === "cup" || kind === "cup-handle") && <><path d="M153 128H287L273 386Q220 405 167 386Z"/><path d="M147 112Q220 92 293 112V135H147Z" fill="#171717"/>{kind === "cup-handle" && <path d="M286 160H326Q349 161 343 202L332 278Q325 300 283 288" strokeWidth="14" fill="none"/>}<g transform="translate(193 228) scale(.42)" stroke="none"><BrandMarkPaths primary="#F7F5F0"/></g></>}
        {kind === "glasses" && <><path d="M58 196Q122 168 194 198L184 272Q123 306 71 266ZM246 198Q318 168 382 196L369 266Q317 306 256 272Z"/><path d="M194 208Q220 190 246 208M58 196 90 156M382 196 350 156" strokeWidth="12"/></>}
        {kind === "bucket" && <><path d="M151 145H289L312 285 365 331Q220 371 75 331L128 285Z"/><path d="M128 282Q220 305 312 282"/><g transform="translate(193 212) scale(.42)" stroke="none"><BrandMarkPaths primary="#F7F5F0"/></g></>}
        {kind === "slides" && <><path d="M122 125Q174 86 201 147L192 365Q143 419 103 364ZM244 147Q276 86 324 125L339 364Q295 419 249 365Z"/><path d="M111 202Q154 169 198 201L196 265Q147 234 108 266ZM246 201Q286 169 331 202L335 266Q291 234 248 265Z" fill="#484848"/></>}
      </g>
    </svg>
  );
}
