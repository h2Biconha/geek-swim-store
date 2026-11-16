import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {assertOrigin,requireCustomer,failure} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
import {rateLimit} from "@/lib/server/accounts";
import {createStripeCheckout} from "@/lib/server/stripe-payments";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{
 try{assertOrigin(request);const customer=await requireCustomer(request);await rateLimit("stripe:"+customer.id,20);
 const body=await readJson(request,2048);
 return NextResponse.json(await createStripeCheckout(typeof body.reservationId==="string"?body.reservationId:"",customer.id),{headers:{"Cache-Control":"no-store"}});
 }catch(error){return failure(error);}
});}
