"use client";
import { useCatalog } from "@/context/CatalogContext";
import { createContext,useContext,useEffect,useState,type ReactNode } from "react";
import {cartTotals} from "@/lib/cart-totals";
import { type Product } from "@/data/products";
import { useLocalState } from "@/lib/local-state";
import { track } from "@/lib/analytics";
import {readCartItems,type StoredCartItem} from "@/lib/cart-storage";
import {productForSelection} from "@/lib/product-selection";
export type CartItem={key:string;product:Product;size:string;quantity:number};
type StoredItem=StoredCartItem;
type CartState={
  items:CartItem[];count:number;subtotalCents:number;totalCents:number|null;unpricedCount:number;open:boolean;postalCode:string;
  setOpen:(open:boolean)=>void;setPostalCode:(cep:string)=>void;
  addItem:(product:Product,size:string)=>void;
  changeQuantity:(key:string,amount:number)=>void;
};
const CartContext=createContext<CartState|null>(null);
export function CartProvider({children}:{children:ReactNode}){
  const products = useCatalog();
  const [saved,setSaved]=useLocalState<StoredItem[]>("geek_swim_cart",[]);
  const [postalCode,setPostalCode]=useLocalState<string>("geek_swim_cart_cep","");
  const [open,setOpen]=useState(false);
  useEffect(()=>{if(open)window.dispatchEvent(new Event("geek-swim:catalog-refresh"));},[open]);
  const items:CartItem[]=readCartItems(saved).flatMap(item=>{
    if(!item||typeof item!=="object")return [];
    const product=products.find(product=>product.id===item.productId);
    if(!product||!product.sizes.includes(item.size)||!Number.isFinite(item.quantity)||item.quantity<1)return [];
    return [{key:item.key,product:productForSelection(product,item.size),size:item.size,quantity:Math.min(99,Math.floor(item.quantity))}];
  });
  function addItem(product:Product,size:string){
    const latest=products.find(item=>item.id===product.id);if(!latest)return;product=latest;
    if(!product.sizes.includes(size)||product.stock===0)return;
    const key=crypto.randomUUID();
    setSaved(previous=>{
      const current=readCartItems(previous);
      if(product.stock!=null&&current.filter(item=>item.productId===product.id).reduce((sum,item)=>sum+item.quantity,0)>=product.stock)return current;
      const exists=current.find(item=>item.productId===product.id&&item.size===size);
      return exists?current.map(item=>item.key===exists.key?{...item,quantity:Math.min(99,item.quantity+1)}:item):[...current,{key,productId:product.id,size,quantity:1}];
    });
    track("add_to_cart",{product_id:product.id,collection:product.collectionType,size,quantity:1});
  }
  function changeQuantity(key:string,amount:number){const target=items.find(item=>item.key===key);if(!target||!Number.isInteger(amount))return;if(amount>0&&target.product.stock!=null&&items.filter(item=>item.product.id===target.product.id).reduce((sum,item)=>sum+item.quantity,0)+amount>target.product.stock)return;setSaved(current=>readCartItems(current).map(item=>item.key===key?{...item,quantity:Math.min(99,Math.max(0,item.quantity+amount))}:item).filter(item=>item.quantity>0));}
  return <CartContext.Provider value={{items,...cartTotals(items),open,setOpen,postalCode:typeof postalCode==="string"?postalCode:"",setPostalCode,addItem,changeQuantity}}>{children}</CartContext.Provider>;
}

export function useCart(){const cart=useContext(CartContext);if(!cart)throw new Error("useCart requires CartProvider");return cart;}
