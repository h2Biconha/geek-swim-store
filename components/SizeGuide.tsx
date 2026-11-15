"use client";
import {useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type {Product} from '@/data/products';
import {getSizeChart} from '@/data/size-charts';
import Modal from './Modal';

export default function SizeGuide({product}:{product:Product}){
 const [open,setOpen]=useState(false);const chart=getSizeChart(product);const accessory=product.fit==='accessory';
 const availableSizes=product.sizeOptions||product.sizes;
 const rows=chart?.rows.filter(row=>availableSizes.includes(row.size))||[];
 return <><button type="button" className="text-link fit-guide-button" onClick={()=>setOpen(true)}>{chart?'Tabela de medidas':accessory?'Medidas e ajuste':'Como escolher o tamanho'} ↗</button>
 {open&&<Modal title={accessory?'MEDIDAS & AJUSTE':'TAMANHOS & MEDIDAS'} onClose={()=>setOpen(false)} className="size-guide-modal">
 <h2>{chart?`Medidas — ${chart.name}`:accessory?'Medidas do acessório':'Escolha seu tamanho'}</h2>
 {chart?<><p>Medidas da peça em centímetros. A largura é medida com a roupa estendida; não é a circunferência do corpo.</p>
 <div className="size-chart-scroll" tabIndex={0} role="region" aria-label="Tabela de medidas em centímetros"><table className="size-chart-table"><caption>{product.name}</caption><thead><tr><th scope="col">Tamanho</th>{chart.columns.map(column=><th scope="col" key={column}>{column} (cm)</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.size}><th scope="row">{row.size}</th>{row.values.map((value,i)=><td key={i}>{value.toLocaleString('pt-BR')}</td>)}</tr>)}</tbody></table></div>
 {availableSizes.some(size=>!rows.some(row=>row.size===size))&&<p>Para os tamanhos que não constam nesta tabela, confirme as medidas no atendimento.</p>}
 {chart.tolerance&&<p className="store-note">O fornecedor informa possível variação de até {chart.tolerance} cm devido à fabricação.</p>}
 {chart.key==='regata_machao'&&<p className="store-note">¹ “Manga” é a medida indicada no gabarito da regata; confira a seta na imagem.</p>}
 <details className="size-chart-original"><summary>Ver gabarito de medição</summary><Image src={`/size-charts/${chart.key}.webp`} alt={`Gabarito original de medição ${chart.name}`} width={800} height={800} sizes="(max-width: 700px) 90vw, 700px"/></details>
 <p className="store-note">Fonte: tabela do fornecedor HotPrinti, edição 2025, conferida em novembro de 2026.</p></>:<p>{accessory?"Não há tabela específica confirmada para este acessório. Consulte o atendimento para medidas e ajuste.":"A tabela específica desta peça ainda está em confirmação. Consulte o atendimento para conferir as medidas antes de escolher o tamanho."}</p>}
 {!accessory&&<p>Compare com uma peça que já veste bem: meça de axila a axila e do ponto mais alto do ombro até a barra. Para shorts e bermudas, siga as setas do gabarito.</p>}
 <Link href="/atendimento" className="text-link" onClick={()=>setOpen(false)}>{accessory?'Consultar medidas e ajuste':'Tirar dúvidas sobre o tamanho'} ↗</Link>
 </Modal>}</>;
}
