import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {requireAdmin} from "@/lib/server/admin-auth";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
import {outboxStatus,retryOutbox} from "@/lib/server/outbox";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{try{await requireAdmin(request);return NextResponse.json(await outboxStatus(),{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});}
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);await requireAdmin(request);const data=await readJson(request,2048);await retryOutbox(data.id);return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});}
