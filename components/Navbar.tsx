"use client";
import {useCatalog} from "@/context/CatalogContext";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import BrandLogo from "./BrandLogo";
import CartDrawer from "./CartDrawer";
import NavigationDrawer from "./NavigationDrawer";
import SearchModal from "./SearchModal";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
export default function Navbar(){
  const catalog=useCatalog();
  const pathname=usePathname();const {count,open,setOpen}=useCart();const {profile}=useAuth();
  const [panel,setPanel]=useState<"menu"|"search"|null>(null);
  if(pathname==="/checkout")return <header className="checkout-nav section-wrap"><Link href="/" aria-label="GEEK SWIM / início"><BrandLogo size="md"/></Link><Link href="/colecoes/solar-mode" className="text-link">Voltar à loja ↗</Link></header>;
  return <><header className="navbar maison-navbar"><div className="announcement"><i/>DROP 01 // SOLAR MODE</div><div className="maison-nav-inner">
    <div className="nav-zone nav-zone-left"><button data-track="nav:menu" aria-label="Abrir menu" aria-expanded={panel==="menu"} onClick={()=>setPanel("menu")}><Menu size={19}/><span>Menu</span></button><button data-track="nav:search" aria-label="Buscar peças" onClick={()=>setPanel("search")}><Search size={18}/><span>Buscar</span></button></div>
    <Link className="maison-brand" href="/" data-track="nav:home" aria-label="GEEK SWIM / início"><BrandLogo size="md"/></Link>
    <div className="nav-zone nav-zone-right"><Link href="/atendimento" className="nav-support" aria-current={pathname==="/atendimento"?"page":undefined} data-track="nav:support">Atendimento</Link><Link href="/conta" aria-label="Minha conta" aria-current={pathname==="/conta"?"page":undefined} data-track="nav:account"><UserRound size={17}/><span>{profile?profile.name.split(" ")[0]:"Conta"}</span></Link><button className={`bag-button ${count?"has-items":""}`} onClick={()=>setOpen(true)} data-track="nav:cart" aria-label={`Abrir sacola, ${count} itens`}><ShoppingBag size={18}/><span>Sacola</span><span className="bag-count">{String(count).padStart(2,"0")}</span></button></div>
  </div><nav className="desktop-navigation" aria-label="Navegação principal">{[["/colecoes/solar-mode","Drop 01"],["/colecoes/essenciais","Essenciais"],["/departamento/masculino","Masculino"],["/departamento/feminino","Feminino"],["/departamento/infantil","Infantil"],["/presentes","Presentes"]].filter(([href])=>!href.endsWith("infantil")||catalog.some(product=>product.department==="infantil")).map(([href,label])=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} data-track={`nav:destination:${href}`}>{label}</Link>)}</nav></header>{panel==="menu"&&<NavigationDrawer pathname={pathname} onClose={()=>setPanel(null)}/>} {panel==="search"&&<SearchModal onClose={()=>setPanel(null)}/>} {open&&<CartDrawer onClose={()=>setOpen(false)}/>}</>;
}
