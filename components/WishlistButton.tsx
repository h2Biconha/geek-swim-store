"use client";
import { Heart } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
export default function WishlistButton({id}:{id:string}){const {wishlist,toggleWishlist}=useAuth();const saved=wishlist.includes(id);return <button className={`wishlist-button ${saved?"is-saved":""}`} aria-pressed={saved} aria-label={saved?"Remover dos favoritos":"Salvar na lista de desejos"} data-track={`wishlist:${id}`} onClick={()=>toggleWishlist(id)}><Heart size={19} fill={saved?"currentColor":"none"}/><span>{saved?"Salvo":"Favoritar"}</span></button>;}
