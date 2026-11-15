import {withStoreRequest} from "@/lib/server/store-database";
import { readJson, clientKey } from "@/lib/server/request-security";
import { NextRequest,NextResponse } from "next/server";
import { registerAccount,createSession,rateLimit,AccountError } from "@/lib/server/accounts";
import { assertOrigin,failure,sessionCookie } from "@/lib/server/auth-http";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{
  assertOrigin(request);if(Number(request.headers.get("content-length")||0)>32768)throw new AccountError("Cadastro muito extenso.");
  (await rateLimit("register:"+clientKey(request),10));
  const data=await readJson(request);const profile=await registerAccount(data,data.password);
  const response=NextResponse.json({profile},{status:201,headers:{"Cache-Control":"no-store"}});
  sessionCookie(response,request,(await createSession(profile.id)));return response;
}catch(error){return failure(error);}});}
