"use client";
import { useId,useState } from "react";
import { Eye,EyeOff } from "lucide-react";

export default function PasswordField({label,value,onChange,error,confirmation=false,login=false}:{label:string;value:string;onChange:(value:string)=>void;error?:string;confirmation?:boolean;login?:boolean}){
  const id=useId();const [visible,setVisible]=useState(false);const [caps,setCaps]=useState(false);
  return <div className="password-field"><label htmlFor={id}>{label}</label><div className="password-input"><input id={id} required type={visible?"text":"password"} autoComplete={login?"current-password":"new-password"} minLength={login?undefined:12} maxLength={128} value={value} aria-invalid={!!error} aria-describedby={`${id}-help${error?` ${id}-error`:""}`} onChange={event=>onChange(event.target.value)} onKeyUp={event=>setCaps(event.getModifierState("CapsLock"))} onBlur={()=>setCaps(false)}/><button type="button" aria-label={`${visible?"Ocultar":"Mostrar"} ${confirmation?"confirmação da senha":"senha"}`} aria-pressed={visible} aria-controls={id} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div><small id={`${id}-help`}>{login?"Use a senha que você criou para esta conta.":confirmation?"Digite novamente a mesma senha.":"Use de 12 a 128 caracteres. Você pode usar uma frase fácil de lembrar."}</small>{caps&&<small className="caps-warning" role="status">Caps Lock está ativado.</small>}{error&&<span id={`${id}-error`} className="field-error">{error}</span>}</div>;
}
