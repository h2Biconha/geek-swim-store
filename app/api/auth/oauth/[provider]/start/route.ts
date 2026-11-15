import {withStoreRequest} from "@/lib/server/store-database";
import { NextRequest,NextResponse } from "next/server";
import { isProvider,startOAuth } from "@/lib/server/oauth";
import { failure } from "@/lib/server/auth-http";
export async function GET(request:NextRequest,{params}:{params:Promise<{provider:string}>}){return withStoreRequest(async()=>{try{const {provider}=await params;if(!isProvider(provider))return NextResponse.json({error:"Provedor inválido."},{status:404});return await startOAuth(request,provider);}catch(error){return failure(error);}});}
