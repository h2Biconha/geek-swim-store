import {createHash,timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {failure} from "@/lib/server/auth-http";
import {deliverOutbox} from "@/lib/server/outbox";
export async function POST(request:NextRequest){
  const secret=process.env.GEEK_SWIM_OPERATIONS_TOKEN;
  const supplied=request.headers.get("authorization")||"";
  const digest=(value:string)=>createHash("sha256").update(value).digest();
  if(!secret||!timingSafeEqual(digest(supplied),digest("Bearer "+secret)))return NextResponse.json({error:"Acesso não autorizado."},{status:401});
  return withStoreRequest(async()=>{try{return NextResponse.json(await deliverOutbox(),{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});
}
