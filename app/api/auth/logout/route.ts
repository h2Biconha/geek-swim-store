import {withStoreRequest} from "@/lib/server/store-database";
import { NextRequest,NextResponse } from "next/server";
import { revokeSession } from "@/lib/server/accounts";
import { SESSION_COOKIE,assertOrigin,failure,sessionCookie } from "@/lib/server/auth-http";
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);(await revokeSession(request.cookies.get(SESSION_COOKIE)?.value));const response=NextResponse.json({ok:true});sessionCookie(response,request,"",0);return response;}catch(error){return failure(error);}});}
