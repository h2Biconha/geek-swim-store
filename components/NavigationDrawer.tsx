"use client";
import {useCatalog} from "@/context/CatalogContext";
import Link from "next/link";
import Modal from "./Modal";

const shopLinks=[
  {label:"Drop 01",href:"/colecoes/solar-mode",detail:"SOLAR MODE"},
  {label:"Essenciais",href:"/colecoes/essenciais"},
  {label:"Masculino",href:"/departamento/masculino"},
  {label:"Feminino",href:"/departamento/feminino"},
  {label:"Infantil",href:"/departamento/infantil"},
  {label:"Guia de Presentes",href:"/presentes"},
];
const brandLinks=[["Nossa História","/nossa-historia"]];
export default function NavigationDrawer({onClose,pathname}:{onClose:()=>void;pathname:string}){
  const catalog=useCatalog();
  return <Modal title="MENU" onClose={onClose} className="navigation-drawer clean-navigation">
    <nav className="clean-shop-links" aria-label="Coleções e departamentos">{shopLinks.filter(link=>!link.href.endsWith("infantil")||catalog.some(product=>product.department==="infantil")).map(link=><Link key={link.href} href={link.href} aria-current={pathname===link.href?"page":undefined} onClick={onClose} data-track={`drawer:${link.href}`}><span>{link.label}{link.detail&&<small>{link.detail}</small>}</span><span className="clean-link-arrow" aria-hidden="true">↗</span></Link>)}</nav>
    <nav className="clean-brand-links" aria-label="A marca">{brandLinks.map(([label,href])=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} onClick={onClose} data-track={`drawer:${href}`}>{label}</Link>)}</nav>
    <nav className="clean-utility-links" aria-label="Links de apoio">{[["Início","/"],["Atendimento","/atendimento"],["Minha Conta","/conta"],["Políticas","/politicas"]].map(([label,href])=><Link key={href} href={href} onClick={onClose} data-track={`drawer:${href}`}>{label}</Link>)}</nav>
  </Modal>;
}
