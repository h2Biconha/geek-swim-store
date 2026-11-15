"use client";
import {usePathname} from "next/navigation";
import Link from "next/link";
import type {ReactNode} from "react";
export default function StoreChrome({children}:{children:ReactNode}){return usePathname()==="/checkout"?<footer className="checkout-help section-wrap"><span>GEEK SWIM</span><Link href="/atendimento">Precisa de ajuda?</Link><Link href="/politicas?secao=privacidade">Privacidade</Link><Link href="/politicas?secao=trocas">Trocas e devoluções</Link></footer>:children;}
