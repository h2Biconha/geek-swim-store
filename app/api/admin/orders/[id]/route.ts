import {withStoreRequest} from "@/lib/server/store-database";
import {NextRequest,NextResponse} from "next/server";
import {revalidateTag,revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/server/admin-auth";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
import {accountDatabase,cleanupExpiredOrders,AccountError} from "@/lib/server/accounts";
import {orderStatuses,transitionOrder,type OrderStatus} from "@/lib/server/order-lifecycle";
import {CATALOG_TAG} from "@/lib/server/catalog";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){return withStoreRequest(async()=>{try{
  assertOrigin(request);const admin=(await requireAdmin(request)),{id}=await params,body=await readJson(request,2048);(await cleanupExpiredOrders());
  if(typeof body.status!=="string"||!orderStatuses.includes(body.status as OrderStatus))throw new AccountError("Estado inválido.");
  if(body.status==="paid"&&process.env.NEXT_PUBLIC_CHECKOUT_MODE==="stripe")throw new AccountError("O pagamento será confirmado automaticamente pela Stripe.",409);
  if(body.status==="paid"&&body.paymentVerified!==true)throw new AccountError("Confira o crédito no banco antes de confirmar o pagamento.");
  const order=(await transitionOrder((await accountDatabase()),id,body.status as OrderStatus,admin.id,undefined,body.trackingCode));revalidateTag(CATALOG_TAG,{expire:0});revalidatePath("/","layout");return NextResponse.json({order},{headers:{"Cache-Control":"no-store"}});
}catch(error){return failure(error);}});}
