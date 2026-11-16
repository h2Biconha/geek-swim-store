"use client";
import {useEffect,useState} from "react";
export function useCheckoutPolicy(){
  const [policy,setPolicy]=useState({freeShipping:false,fixedShipping:true});
  useEffect(()=>{const controller=new AbortController();void fetch("/api/checkout-policy",{cache:"no-store",signal:controller.signal}).then(async response=>{if(response.ok){const data=await response.json();if(!controller.signal.aborted)setPolicy({freeShipping:data.freeShipping===true,fixedShipping:data.shippingMode!=="correios"});}}).catch(()=>{});return()=>controller.abort();},[]);
  return policy;
}
export function useFreeShipping(){return useCheckoutPolicy().freeShipping;}
