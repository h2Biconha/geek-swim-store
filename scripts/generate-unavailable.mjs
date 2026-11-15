import { readFileSync, writeFileSync } from "node:fs";

// Keep the independent fallback usable without Next.js, a database or assets.
const source = readFileSync(new URL("../components/RecoveryScreen.tsx",import.meta.url),"utf8");
const styles = source.match(/export const recoveryStyles = `([\s\S]*?)`;/)?.[1];
if (!styles) throw new Error("Estilos da tela de recuperação não encontrados.");
const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><title>Uma pausa — GEEK SWIM</title><style>body{margin:0}${styles}</style></head>
<body><main id="conteudo" class="gs-recovery" aria-labelledby="recovery-title">
<div class="gs-recovery-top"><a href="/" aria-label="GEEK SWIM, início">GEEK<span>SWIM</span></a><span>SEU UNIVERSO CONTINUA AQUI</span></div>
<section class="gs-recovery-card"><div class="gs-recovery-art" aria-hidden="true"><span>GS</span><i></i><b>PAUSE / RESUME</b></div>
<div class="gs-recovery-copy"><p class="gs-recovery-label">UMA PAUSA. JÁ VOLTAMOS.</p><h1 id="recovery-title">Só uma pausa<br>no nosso universo.</h1><p role="status">Estamos temporariamente indisponíveis. Aguarde um instante e tente novamente.</p>
<div class="gs-recovery-buttons"><a href="/" style="background:#111;color:#fff;min-height:48px;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:600">Tentar novamente ↻</a><a href="/">Voltar ao início ↗</a></div>
<p class="gs-recovery-note">Se continuar, volte mais tarde. Sua experiência merece acontecer por inteiro.</p></div></section>
<footer>GEEK SWIM <span>IDENTIDADE QUE VESTE. CUIDADO QUE FICA.</span></footer></main></body></html>`;
writeFileSync(new URL("../public/indisponivel.html",import.meta.url),html);
console.log("Página independente gerada: public/indisponivel.html");
