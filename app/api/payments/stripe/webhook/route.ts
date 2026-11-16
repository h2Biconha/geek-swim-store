import {NextRequest,NextResponse} from "next/server";
import {revalidateTag} from "next/cache";
import {withStoreRequest} from "@/lib/server/store-database";
import {readBody} from "@/lib/server/request-security";
import {failure} from "@/lib/server/auth-http";
import {stripeClient,handleStripeEvent} from "@/lib/server/stripe-payments";
import {CATALOG_TAG} from "@/lib/server/catalog";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{
 const secret=process.env.STRIPE_WEBHOOK_SECRET;
 if(!secret)return NextResponse.json({error:"Integração indisponível."},{status:503});
 const signature=request.headers.get("stripe-signature");if(!signature)return NextResponse.json({error:"Assinatura ausente."},{status:400});
 try{
  const raw=await readBody(request,262144);let event;
  try{event=stripeClient().webhooks.constructEvent(raw,signature,secret);}catch{return NextResponse.json({error:"Assinatura inválida."},{status:400});}
  await handleStripeEvent(event);revalidateTag(CATALOG_TAG,{expire:0});
  return NextResponse.json({received:true},{headers:{"Cache-Control":"no-store"}});
 }catch(error){return failure(error);}
});}
