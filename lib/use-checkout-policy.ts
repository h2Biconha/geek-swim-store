"use client";
import {useEffect,useState} from "react";
export function useFreeShipping(){
  const [free,setFree]=useState(false);
  useEffect(()=>{const controller=new AbortController();void fetch("/api/checkout-policy",{cache:"no-store",signal:controller.signal}).then(async response=>{if(response.ok){const data=await response.json();if(!controller.signal.aborted)setFree(data.freeShipping===true);}}).catch(()=>{});return()=>controller.abort();},[]);
  return free;
}
