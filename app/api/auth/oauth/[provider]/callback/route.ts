import { NextRequest,NextResponse } from "next/server";
import { finishOAuth,isProvider } from "@/lib/server/oauth";
async function callback(request:NextRequest,{params}:{params:Promise<{provider:string}>}){const {provider}=await params;if(!isProvider(provider))return NextResponse.json({error:"Provedor inválido."},{status:404});return (await finishOAuth(request,provider));}
export const GET=callback;
export const POST=callback;
