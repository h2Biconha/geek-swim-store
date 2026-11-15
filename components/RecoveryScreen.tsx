"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Recovery must allow full document navigation when the router or root layout has failed. */

import { useEffect, useState } from "react";

export default function RecoveryScreen({ retry }: { retry: () => void }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync(); window.addEventListener("online", sync); window.addEventListener("offline", sync);
    return () => { window.removeEventListener("online", sync); window.removeEventListener("offline", sync); };
  }, []);
  return <main id="conteudo" className="gs-recovery" aria-labelledby="recovery-title">
    <style>{recoveryStyles}</style>
    <div className="gs-recovery-top"><a href="/" aria-label="GEEK SWIM, início">GEEK<span>SWIM</span></a><span>SEU UNIVERSO CONTINUA AQUI</span></div>
    <section className="gs-recovery-card">
      <div className="gs-recovery-art" aria-hidden="true"><span>GS</span><i/><b>PAUSE / RESUME</b></div>
      <div className="gs-recovery-copy"><p className="gs-recovery-label">UMA PAUSA. JÁ VOLTAMOS.</p>
        <h1 id="recovery-title">Só uma pausa<br/>no nosso universo.</h1>
        <p role="status">{offline ? "Parece que seu dispositivo está sem conexão. Confira sua internet e tente novamente." : "Não conseguimos carregar esta página agora. Aguarde um instante e tente novamente."}</p>
        <div className="gs-recovery-buttons"><button type="button" onClick={retry}>Tentar novamente <span aria-hidden="true">↻</span></button><a href="/">Voltar ao início ↗</a></div>
        <p className="gs-recovery-note">Se continuar, volte mais tarde. Sua experiência merece acontecer por inteiro.</p>
      </div>
    </section>
    <footer>GEEK SWIM <span>IDENTIDADE QUE VESTE. CUIDADO QUE FICA.</span></footer>
  </main>;
}

export const recoveryStyles = `
.gs-recovery{box-sizing:border-box;min-height:100svh;background:#f7f5f0;color:#111;padding:32px clamp(20px,6vw,96px);font-family:var(--font-body,Arial),sans-serif;display:flex;flex-direction:column;gap:32px}.gs-recovery *{box-sizing:border-box}.gs-recovery-top{display:flex;justify-content:space-between;gap:20px;align-items:center}.gs-recovery-top>a{font-weight:900;font-size:24px;letter-spacing:-1px;text-decoration:none;color:#111}.gs-recovery-top>a>span{color:#ff4d00}.gs-recovery-top>span,.gs-recovery footer{font-size:10px;letter-spacing:1.5px}.gs-recovery-card{margin:auto 0;display:grid;grid-template-columns:.8fr 1.2fr;align-items:center;border:1px solid #d6d1c4;border-radius:24px;overflow:hidden;background:#edeae2}.gs-recovery-art{position:relative;min-height:420px;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at center,#ff4d0020,transparent 65%)}.gs-recovery-art>span{font-weight:900;font-size:clamp(100px,18vw,230px);letter-spacing:-.1em;padding-right:.1em;color:#111;z-index:1}.gs-recovery-art>i{position:absolute;width:290px;height:290px;border:1px solid #ff4d00;border-radius:50%;transform:rotate(-20deg) scaleX(.8)}.gs-recovery-art>b{position:absolute;bottom:32px;font-size:10px;letter-spacing:3px;color:#5a5852}.gs-recovery-copy{padding:48px clamp(24px,4vw,64px);background:#f7f5f0}.gs-recovery-label{font-size:10px;font-weight:700;letter-spacing:2px;color:#b73500}.gs-recovery h1{font-family:var(--font-display,Arial),sans-serif;font-size:clamp(34px,4.7vw,64px);line-height:1.06;letter-spacing:-.055em;font-weight:600;margin:24px 0}.gs-recovery-copy>p:not(.gs-recovery-label){color:#5a5852;font-size:15px;line-height:1.8;max-width:480px}.gs-recovery-buttons{display:flex;flex-wrap:wrap;align-items:center;gap:24px;margin:28px 0}.gs-recovery-buttons button{border:0;border-radius:8px;background:#111;color:#fff;min-height:48px;padding:14px 22px;font:600 14px Arial,sans-serif;cursor:pointer}.gs-recovery-buttons button:hover{background:#c83c00}.gs-recovery-buttons button>span{margin-left:16px}.gs-recovery-buttons a{color:#111;font-size:14px;text-underline-offset:5px;min-height:44px;display:inline-flex;align-items:center}.gs-recovery :is(a,button):focus-visible{outline:3px solid #ff4d00;outline-offset:5px}.gs-recovery-copy>.gs-recovery-note{font-size:12px!important;border-top:1px solid #d6d1c4;padding-top:24px}.gs-recovery footer{display:flex;justify-content:space-between;gap:20px;line-height:1.8;color:#5a5852}@media(max-width:680px){.gs-recovery{padding:24px 16px;gap:24px}.gs-recovery-top>span{display:none}.gs-recovery-card{grid-template-columns:1fr;border-radius:16px}.gs-recovery-art{min-height:180px}.gs-recovery-art>span{font-size:110px}.gs-recovery-art>i{width:160px;height:160px}.gs-recovery-art>b{bottom:12px;font-size:8px}.gs-recovery-copy{padding:24px}.gs-recovery h1{font-size:38px}.gs-recovery footer{flex-direction:column;gap:4px}.gs-recovery-buttons{gap:12px 20px}}`;
