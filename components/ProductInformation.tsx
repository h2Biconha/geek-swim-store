import Link from "next/link";
import type {Product} from "@/data/products";


export default function ProductInformation({product}:{product:Product}){
  const solar = product.collectionSlug === "solar-mode";
  return <section className="product-information clean-product-information" aria-labelledby="product-information-title">
    <div className="product-information-heading"><h2 id="product-information-title">{solar ? "A peça, por inteiro." : "Detalhes da peça"}</h2></div>
    <div className="product-information-accordions">
      <details><summary>{solar ? "A edição" : "Sobre a coleção"}<span aria-hidden="true">+</span></summary><div className="product-information-body"><p>{product.drop}</p><p>{product.storytelling.edition}</p></div></details>
      <details><summary>{solar ? "Caimento & cuidado" : "Material & acabamento"}<span aria-hidden="true">+</span></summary><div className="product-information-body"><dl>
        <div><dt>Modelagem</dt><dd>{product.fit==="oversized"?(product.name.includes("Boxy")?"Boxy: ampla, com proporção quadrada.":"Oversized: volume amplo e caimento solto."):product.fit==="babylook"?"Babylook: silhueta acinturada, próxima ao corpo.":product.fit==="cropped"?"Cropped: silhueta curta e caimento solto.":product.fit==="longline"?"Long-Line: silhueta alongada.":product.fit==="accessory"?"Acessório com proporções próprias.":"Tradicional: volume equilibrado."}</dd></div>
        <div><dt>Cor</dt><dd>{product.tone}</dd></div><div><dt>{solar ? "O toque" : "Material e composição"}</dt><dd>{product.material}</dd></div>
        <div><dt>{solar ? "A assinatura" : "Acabamento"}</dt><dd>{product.finish}</dd></div>
        <div><dt>Medidas e cuidados</dt><dd>{product.technicalSheet.measurements} {product.technicalSheet.care}</dd></div>
      </dl></div></details>
      <details><summary>{solar ? "A assinatura da peça" : "Ideia da peça"}<span aria-hidden="true">+</span></summary><div className="product-information-body"><p>{product.storytelling.idea}</p><p>{product.storytelling.concept}</p></div></details>
      <details><summary>Políticas da loja<span aria-hidden="true">+</span></summary><div className="product-information-body product-policy-links"><p>Confira como funcionam a reserva, a entrega, as solicitações de troca e o uso dos seus dados.</p><Link href="/politicas?secao=reservas" data-track="product-policy:reservas">Reservas & confirmação ↗</Link><Link href="/politicas?secao=entregas" data-track="product-policy:entregas">Entregas & prazos ↗</Link><Link href="/politicas?secao=trocas" data-track="product-policy:trocas">Trocas & devoluções ↗</Link><Link href="/politicas?secao=privacidade" data-track="product-policy:privacidade">Privacidade & dados ↗</Link></div></details>
    </div>
  </section>;
}
