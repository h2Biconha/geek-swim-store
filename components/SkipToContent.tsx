"use client";
export default function SkipToContent(){return <button className="skip-link" onClick={()=>{const main=document.getElementById("conteudo");if(main){main.setAttribute("tabindex","-1");main.focus({preventScroll:true});main.scrollIntoView({behavior:"instant"});}}}>Pular para o conteúdo</button>;}
