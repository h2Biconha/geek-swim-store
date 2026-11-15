import {withStoreRequest} from "@/lib/server/store-database";
import {randomBytes} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {readJson,clientKey} from "@/lib/server/request-security";
import {rateLimit} from "@/lib/server/accounts";
import {adminIdentity,ADMIN_COOKIE} from "@/lib/server/admin-auth";
import {recordProductView} from "@/lib/server/product-analytics";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{
  assertOrigin(request);
  if(request.cookies.get("gs_analytics_optout")?.value==="1"||request.headers.get("dnt")==="1"||request.headers.get("sec-gpc")==="1"||(await adminIdentity(request.cookies.get(ADMIN_COOKIE)?.value)))return new NextResponse(null,{status:204});
  (await rateLimit("product-views:"+clientKey(request),300));
  const body=await readJson(request,1024),previous=request.cookies.get("gs_viewer")?.value,token=previous&&/^[a-f0-9]{32}$/.test(previous)?previous:randomBytes(16).toString("hex");
  (await recordProductView(body.productId,token));
  const response=new NextResponse(null,{status:204,headers:{"Cache-Control":"no-store"}});
  response.cookies.set("gs_viewer",token,{httpOnly:true,sameSite:"lax",secure:request.nextUrl.protocol==="https:"||process.env.GEEK_SWIM_SECURE_COOKIE==="true",maxAge:86400,path:"/"});return response;
}catch(error){return failure(error);}});}
