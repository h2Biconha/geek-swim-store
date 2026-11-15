import {withStoreRequest} from "@/lib/server/store-database";
import {cleanupExpiredOrders} from "@/lib/server/accounts";
import {NextRequest,NextResponse} from "next/server";
import {requireAdmin} from "@/lib/server/admin-auth";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
import {listPixReservations,releasePixQuote} from "@/lib/server/pix-quotes";
const headers={"Cache-Control":"no-store"};
export async function GET(request:NextRequest){return withStoreRequest(async()=>{try{(await requireAdmin(request));(await cleanupExpiredOrders());return NextResponse.json({reservations:(await listPixReservations())},{headers});}catch(error){return failure(error);}});}
export async function POST(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);const admin=(await requireAdmin(request)),body=await readJson(request,4096);return NextResponse.json({quote:(await releasePixQuote(body.reservationId,body.shippingCents,admin.id))},{headers,status:201});}catch(error){return failure(error);}});}
