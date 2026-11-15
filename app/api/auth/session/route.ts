import {withStoreRequest} from "@/lib/server/store-database";
import {cleanupExpiredOrders} from "@/lib/server/accounts";
import { NextRequest,NextResponse } from "next/server";
import { sessionProfile,accountReservations } from "@/lib/server/accounts";
import { SESSION_COOKIE,failure } from "@/lib/server/auth-http";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{try{(await cleanupExpiredOrders());const profile=(await sessionProfile(request.cookies.get(SESSION_COOKIE)?.value));return NextResponse.json({profile,reservations:profile?(await accountReservations(profile.id)):[]},{headers:{"Cache-Control":"no-store, private"}});}catch(error){return failure(error);}});}
