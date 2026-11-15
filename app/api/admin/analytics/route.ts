import {withStoreRequest} from "@/lib/server/store-database";
import {NextRequest,NextResponse} from "next/server";
import {requireAdmin} from "@/lib/server/admin-auth";
import {failure} from "@/lib/server/auth-http";
import {productRanking} from "@/lib/server/product-analytics";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{try{(await requireAdmin(request));const days=Number(request.nextUrl.searchParams.get("days")||30);return NextResponse.json((await productRanking([7,30,90].includes(days)?days:30)),{headers:{"Cache-Control":"no-store"}});}catch(error){return failure(error);}});}
