import {withStoreRequest} from "@/lib/server/store-database";
import { readJson, clientKey } from "@/lib/server/request-security";
import { NextRequest,NextResponse } from "next/server";
import { AccountError,createSession,rateLimit } from "@/lib/server/accounts";
import { assertOrigin,failure,sessionCookie } from "@/lib/server/auth-http";
import { completeSocialAccount } from "@/lib/server/oauth-store";
import { clearOAuthCookie,OAUTH_PENDING_COOKIE } from "@/lib/server/oauth";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);if(Number(request.headers.get("content-length")||0)>32768)throw new AccountError("Cadastro muito extenso.");(await rateLimit("social-complete:"+clientKey(request),10));const profile=(await completeSocialAccount(request.cookies.get(OAUTH_PENDING_COOKIE)?.value,await readJson(request)));const response=NextResponse.json({profile},{status:201,headers:{"Cache-Control":"no-store"}});sessionCookie(response,request,(await createSession(profile.id)));clearOAuthCookie(response,request,OAUTH_PENDING_COOKIE);return response;}catch(error){return failure(error);}});}
