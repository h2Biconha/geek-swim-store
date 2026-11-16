import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {clientKey,readJson} from "@/lib/server/request-security";
import {rateLimit,AccountError} from "@/lib/server/accounts";
import {readCatalog} from "@/lib/server/catalog";
import {quoteShipping} from "@/lib/server/shipping-provider";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{
  try{
    assertOrigin(request);const data=await readJson(request,4096),address=clientKey(request);
    await rateLimit("shipping:global",120,60000);if(address!=="shared")await rateLimit("shipping:address:"+address,20,60000);
    if(!Array.isArray(data.items)||!data.items.length||data.items.length>100)throw new AccountError("Confira os itens do pedido.");
    const catalog=await readCatalog();
    const items=data.items.map(item=>{if(!item||typeof item.productId!=="string"||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99)throw new AccountError("Confira a peça e a quantidade.");const product=catalog.find(product=>product.id===item.productId);if(!product)throw new AccountError("Peça não encontrada.",404);return {product,quantity:item.quantity as number};});
    return NextResponse.json({quote:await quoteShipping(items,data.postalCode)},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return failure(error);}
});}
