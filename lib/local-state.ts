"use client";
import { useCallback, useRef, useSyncExternalStore } from "react";
const cache = new Map<string,{raw:string|null;value:unknown}>();
const volatile = new Map<string,string>();
function subscribe(callback:()=>void) {
  window.addEventListener("storage",callback);
  window.addEventListener("geek-swim:storage",callback);
  return ()=>{window.removeEventListener("storage",callback);window.removeEventListener("geek-swim:storage",callback);};
}
function read<T>(key:string,fallback:T):T {
  let raw:string|null=null;
  try {raw=volatile.has(key)?volatile.get(key)!:localStorage.getItem(key);}catch{raw=volatile.get(key)||null;}
  const previous=cache.get(key);
  if(previous&&previous.raw===raw)return previous.value as T;
  let value:T=fallback;
  if(raw)try{value=JSON.parse(raw) as T;}catch{}
  cache.set(key,{raw,value});return value;
}
export function useLocalState<T>(key:string,initial:T) {
  const fallback=useRef(initial).current;
  const get=useCallback(()=>read(key,fallback),[key,fallback]);
  const server=useCallback(()=>fallback,[fallback]);
  const value=useSyncExternalStore(subscribe,get,server);
  const set=useCallback((update:T|((previous:T)=>T))=>{
    const previous=read(key,fallback);
    const next=typeof update==="function"?(update as (previous:T)=>T)(previous):update;
    const raw=JSON.stringify(next);cache.set(key,{raw,value:next});
    try{localStorage.setItem(key,raw);volatile.delete(key);}catch{volatile.set(key,raw);}
    window.dispatchEvent(new Event("geek-swim:storage"));
  },[key,fallback]);
  return [value,set] as const;
}
