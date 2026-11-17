import {NextRequest,NextResponse} from "next/server";
import {requireAdmin} from "@/lib/server/admin-auth";
import {failure} from "@/lib/server/auth-http";
import {withStoreRequest} from "@/lib/server/store-database";
import {operationalReadiness} from "@/lib/server/operational-readiness";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{try{await requireAdmin(request);return NextResponse.json(await operationalReadiness(),{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});}
