import {withStoreRequest} from "@/lib/server/store-database";
import { readJson, clientKey } from "@/lib/server/request-security";
import { NextRequest,NextResponse } from "next/server";
import { loginAccount,createSession,rateLimit } from "@/lib/server/accounts";
import { assertOrigin,failure,sessionCookie } from "@/lib/server/auth-http";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);(await rateLimit("login-address:"+clientKey(request),30));const data=await readJson(request);const profile=await loginAccount(data.email,data.password);const response=NextResponse.json({profile},{headers:{"Cache-Control":"no-store"}});sessionCookie(response,request,(await createSession(profile.id)));return response;}catch(error){return failure(error);}});}
