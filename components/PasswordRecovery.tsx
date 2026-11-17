"use client";
import "@/app/account.css";
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";

export default function PasswordRecovery(){
  const [token,setToken]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirmation,setConfirmation]=useState("");
  const [enabled,setEnabled]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(""),[done,setDone]=useState(false);
  const initialToken=useRef<string|null>(null);
  useEffect(()=>{
    if(initialToken.current===null)initialToken.current=new URLSearchParams(location.hash.slice(1)).get("token")||"";
    const value=initialToken.current;
    if(value)history.replaceState(null,"",location.pathname);
    let active=true;
    void fetch("/api/auth/recovery").then(r=>r.json()).then(data=>{if(active){setToken(value);setEnabled(data.enabled===true);}}).catch(()=>{if(active){setToken(value);setEnabled(false);}});
    return ()=>{active=false;};
  },[]);
  async function submit(event:FormEvent){
    event.preventDefault();setError("");setMessage("");
    if(token&&password!==confirmation){setError("As senhas precisam ser iguais.");return;}
    setBusy(true);
    try{
      const response=await fetch("/api/auth/recovery",{method:token?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(token?{token,password}:{email})});
      const data=await response.json();if(!response.ok)throw Error(data.error||"Não foi possível concluir agora.");
      setMessage(token?"Senha alterada. Entre novamente com a nova senha.":data.message);setDone(true);setPassword("");setConfirmation("");
    }catch(error){setError(error instanceof Error?error.message:"Não foi possível concluir agora.");}finally{setBusy(false);}
  }
  return <section><h1>{token?"Escolha sua nova senha":"Recupere seu acesso"}</h1>{enabled===null&&!token?<p role="status">Verificando disponibilidade…</p>:enabled===false&&!token?<p>A recuperação por e-mail ainda não está disponível. <Link href="/atendimento">Fale com o atendimento</Link> para receber orientação.</p>:!done&&<form className="account-form" onSubmit={submit}>{token?<><label>Nova senha<input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirme a nova senha<input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label></>:<label>Seu e-mail<input required type="email" autoComplete="email" maxLength={150} value={email} onChange={e=>setEmail(e.target.value)}/></label>}<button className="button button-ink" disabled={busy}>{busy?"Aguarde…":token?"Salvar nova senha":"Enviar instruções"}</button></form>}{error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}<Link className="text-link" href="/conta?senha=alterada">Voltar para entrar na conta</Link></section>;
}
