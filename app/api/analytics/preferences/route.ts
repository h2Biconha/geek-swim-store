import {withStoreRequest} from "@/lib/server/store-database";
import {NextRequest,NextResponse} from "next/server";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);const body=await readJson(request,512),disabled=body.disabled===true;const response=NextResponse.json({disabled},{headers:{"Cache-Control":"no-store"}});const secure=request.nextUrl.protocol==="https:"||process.env.GEEK_SWIM_SECURE_COOKIE==="true";response.cookies.set("gs_analytics_optout",disabled?"1":"",{httpOnly:true,sameSite:"lax",secure,path:"/",maxAge:disabled?31536000:0});response.cookies.set("gs_viewer","",{httpOnly:true,sameSite:"lax",secure,path:"/",maxAge:0});return response;}catch(error){return failure(error);}});}
