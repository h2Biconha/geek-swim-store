"use client";
import { useEffect,useId,useRef,useState } from "react";
import { lookupCEP,maskCEP,type Address } from "@/lib/customer";

export type AddressErrors=Partial<Record<keyof Address,string>>;
export function validateAddress(value:Address):AddressErrors {
  const errors:AddressErrors={};
  if(value.cep.replace(/\D/g,"").length!==8)errors.cep="Informe os 8 números do CEP.";
  for(const key of ["street","number","neighborhood","city"] as const)if(!value[key].trim())errors[key]="Preencha este campo.";
  if(!/^[A-Z]{2}$/.test(value.state))errors.state="Selecione o estado.";
  return errors;
}
const states="AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
export default function AddressFields({value,onChange,title,errors={}}:{value:Address;onChange:(address:Address)=>void;title:string;errors?:AddressErrors}){
  const id=useId();const [busy,setBusy]=useState(false);const [feedback,setFeedback]=useState("");const [failed,setFailed]=useState(false);
  const latest=useRef(value);const request=useRef<AbortController|null>(null);const activeCEP=useRef("");
  useEffect(()=>{latest.current=value;},[value]);useEffect(()=>()=>request.current?.abort(),[]);
  function change(key:keyof Address,text:string){const next={...value,[key]:text};latest.current=next;onChange(next);if(key==="cep"){const previous=request.current;request.current=null;previous?.abort();activeCEP.current="";setBusy(false);setFeedback("");}}
  async function lookup(){
    const cep=latest.current.cep;if(cep.replace(/\D/g,"").length!==8||activeCEP.current===cep)return;
    request.current?.abort();const controller=new AbortController();request.current=controller;activeCEP.current=cep;setBusy(true);setFailed(false);setFeedback("");
    const timeout=setTimeout(()=>controller.abort(),10000);
    try{const found=await lookupCEP(cep,controller.signal);if(controller.signal.aborted||latest.current.cep!==cep)return;const next={...latest.current,...found};latest.current=next;onChange(next);setFeedback(found.street?"Endereço encontrado. Confira os dados e informe o número.":"Cidade e estado encontrados. Complete a rua, o bairro e o número.");}
    catch{if(request.current===controller){activeCEP.current="";setFailed(true);setFeedback("Não conseguimos consultar este CEP. Confira os números ou preencha o endereço manualmente.");}}
    finally{clearTimeout(timeout);if(request.current===controller){setBusy(false);request.current=null;}}
  }
  function field(key:keyof Address,label:string,autoComplete:string,required=true){return <label htmlFor={`${id}-${key}`} key={key}>{label}<input id={`${id}-${key}`} name={key} required={required} autoComplete={autoComplete} value={value[key]} maxLength={key==="number"?20:100} aria-invalid={!!errors[key]} aria-describedby={errors[key]?`${id}-${key}-error`:undefined} onChange={event=>change(key,event.target.value)}/>{errors[key]&&<span id={`${id}-${key}-error`} className="field-error">{errors[key]}</span>}</label>;}
  return <fieldset className="address-fields registration-address"><legend>{title}</legend><div className="address-grid"><label htmlFor={`${id}-cep`}>CEP<input id={`${id}-cep`} name="cep" inputMode="numeric" required maxLength={9} autoComplete="shipping postal-code" placeholder="00000-000" value={value.cep} aria-invalid={!!errors.cep} aria-describedby={`${id}-cep-help${errors.cep?` ${id}-cep-error`:""}`} onChange={event=>change("cep",maskCEP(event.target.value))} onBlur={()=>void lookup()}/><small id={`${id}-cep-help`}>Com o CEP, buscamos a rua e a cidade para você.</small>{errors.cep&&<span id={`${id}-cep-error`} className="field-error">{errors.cep}</span>}</label><button className="button button-outline address-lookup" type="button" disabled={busy||value.cep.replace(/\D/g,"").length!==8} onClick={()=>void lookup()}>{busy?"Buscando…":"Buscar endereço"}</button>{feedback&&<p className={`address-feedback${failed?" address-feedback-error":""}`} role="status">{feedback}</p>}{field("street","Rua / Avenida","shipping address-line1")}{field("number","Número (ou s/n)","shipping address-line2")}{field("complement","Complemento (opcional)","off",false)}{field("neighborhood","Bairro","shipping address-level3")}{field("city","Cidade","shipping address-level2")}<label htmlFor={`${id}-state`}>Estado<select id={`${id}-state`} name="state" required autoComplete="shipping address-level1" value={value.state} aria-invalid={!!errors.state} aria-describedby={errors.state?`${id}-state-error`:undefined} onChange={event=>change("state",event.target.value)}><option value="">Selecione</option>{states.map(state=><option key={state}>{state}</option>)}</select>{errors.state&&<span id={`${id}-state-error`} className="field-error">{errors.state}</span>}</label></div></fieldset>;
}
