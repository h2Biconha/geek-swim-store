"use client";
import { useState, type FormEvent } from "react";
import {useSearchParams} from "next/navigation";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";

export default function AdminLogin() {
  const router = useRouter();const params=useSearchParams();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível entrar.");
      router.refresh();
    } catch (error) { setError(error instanceof Error ? error.message : "Tente novamente."); }
    finally { setBusy(false); }
  }
  return <section className="admin-login" aria-labelledby="admin-login-title"><LockKeyhole size={26}/><span className="eyebrow">GEEK SWIM / ACESSO RESTRITO</span><h1 id="admin-login-title">Administração da loja.</h1><p>Entre com seu acesso administrativo para gerenciar o catálogo.</p>
    {params.get("senha")==="alterada"&&<p role="status">Senha alterada. Entre com a nova senha.</p>}<form onSubmit={submit}><label>E-mail administrativo<input name="email" type="email" autoComplete="username" required maxLength={150}/></label><label>Senha administrativa<input name="password" type="password" autoComplete="current-password" required maxLength={128}/></label>
      {error && <p role="alert" className="form-error">{error}</p>}<button className="button button-ink" disabled={busy}>{busy ? "Entrando…" : "Entrar no painel"}</button>
    </form><p className="admin-access-note">O login de cliente não concede acesso a este painel.</p>
  </section>;
}
