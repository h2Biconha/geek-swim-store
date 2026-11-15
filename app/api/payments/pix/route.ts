import {withStoreRequest} from "@/lib/server/store-database";
import {cleanupExpiredOrders,customerOrder} from "@/lib/server/accounts";
import { NextRequest,NextResponse } from "next/server";
import { getPixPayment } from "@/lib/server/pix";
import { failure,requireCustomer } from "@/lib/server/auth-http";
import { customerQuote } from "@/lib/server/pix-quotes";

export async function GET(request:NextRequest) {return withStoreRequest(async()=>{
  try { (await cleanupExpiredOrders());const id=request.nextUrl.searchParams.get("reservationId");
    const customer=id?(await requireCustomer(request)):null;
    if(id&&customer){const order=(await customerOrder(id,customer.id));if(["paid","preparing","shipped","completed"].includes(order.status))return NextResponse.json({state:order.status,paidAt:order.paidAt,message:"Pagamento confirmado pela equipe. Não pague novamente."},{headers:{"Cache-Control":"no-store"}});}
    const quote=id&&customer?(await customerQuote(id,customer.id)):undefined;
    return NextResponse.json({...await getPixPayment(quote?.totalCents,quote?.reservationId.replace(/-/g,"")),...(quote?{quote}:{})},{headers:{"Cache-Control":"no-store"}}); }
  catch(error) { return failure(error); }
});}
