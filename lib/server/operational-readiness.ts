import "server-only";
import {readCatalog} from "./catalog";
import {outboxStatus} from "./outbox";
import {recoveryEnabled} from "./password-recovery";
import {stripeEnabled} from "./stripe-payments";
export async function operationalReadiness(){
  const products=await readCatalog();
  const pending=products.map(product=>{
    const issues:string[]=[];
    if(product.stock==null)issues.push("Estoque sob consulta: confirmar quantidades e variações com o fornecedor.");
    if(!product.priceCents)issues.push("Preço comercial a confirmar.");
    if(!product.imageUrl)issues.push("Foto principal a confirmar.");
    if(!product.technicalSheet?.supplier||/confirmar|consulta/i.test(product.technicalSheet.supplier))issues.push("Fornecedor a confirmar.");
    if(!product.technicalSheet?.measurements||/confirmar|consulta/i.test(product.technicalSheet.measurements))issues.push("Medidas específicas a confirmar.");
    return {id:product.id,name:product.name,issues};
  }).filter(product=>product.issues.length);
  return {products:pending,published:products.length,recovery:recoveryEnabled(),stripeConfigured:stripeEnabled(),outbox:await outboxStatus()};
}
