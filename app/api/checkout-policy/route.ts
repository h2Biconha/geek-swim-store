import {withStoreRequest} from "@/lib/server/store-database";
import {connection} from "next/server";
import {NextResponse} from "next/server";
export async function GET(){return withStoreRequest(async()=>{await connection();return NextResponse.json({freeShipping:process.env.GEEK_SWIM_FREE_SHIPPING==="true",shippingMode:process.env.GEEK_SWIM_SHIPPING_MODE||"fixed"},{headers:{"Cache-Control":"no-store"}});});}
