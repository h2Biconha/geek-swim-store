import {withStoreRequest} from "@/lib/server/store-database";
import {NextRequest,NextResponse} from "next/server";
import {revalidateTag,revalidatePath} from "next/cache";
import {assertOrigin,failure,requireCustomer} from "@/lib/server/auth-http";
import {accountDatabase,cleanupExpiredOrders} from "@/lib/server/accounts";
import {transitionOrder} from "@/lib/server/order-lifecycle";
import {CATALOG_TAG} from "@/lib/server/catalog";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){return withStoreRequest(async()=>{try{assertOrigin(request);const customer=(await requireCustomer(request)),{id}=await params;(await cleanupExpiredOrders());const order=(await transitionOrder((await accountDatabase()),id,"cancelled",customer.id,customer.id));revalidateTag(CATALOG_TAG,{expire:0});revalidatePath("/","layout");return NextResponse.json({order},{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});}
