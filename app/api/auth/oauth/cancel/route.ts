import {withStoreRequest} from "@/lib/server/store-database";
import { NextRequest,NextResponse } from "next/server";
import { assertOrigin,failure } from "@/lib/server/auth-http";
import { discardPendingIdentity } from "@/lib/server/oauth-store";
import { clearOAuthCookie,OAUTH_PENDING_COOKIE } from "@/lib/server/oauth";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);(await discardPendingIdentity(request.cookies.get(OAUTH_PENDING_COOKIE)?.value));const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});clearOAuthCookie(response,request,OAUTH_PENDING_COOKIE);return response;}catch(error){return failure(error);}});}
