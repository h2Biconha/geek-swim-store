import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {requireCustomer,failure} from "@/lib/server/auth-http";
import {customerOrder,cleanupExpiredOrders} from "@/lib/server/accounts";
import {customerQuote,type PixQuote} from "@/lib/server/pix-quotes";
import {AccountError} from "@/lib/server/errors";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{
 try{const customer=await requireCustomer(request);await cleanupExpiredOrders();
 const id=request.nextUrl.searchParams.get("reservationId")||"",order=await customerOrder(id,customer.id);
 let quote:PixQuote|null=null;
 if(order.status==="request_prepared")try{quote=await customerQuote(id,customer.id);}catch(error){if(!(error instanceof AccountError&&error.status===409))throw error;}
 return NextResponse.json({state:order.status,paidAt:order.paidAt,totalCents:quote?.totalCents??null},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return failure(error);}
});}
