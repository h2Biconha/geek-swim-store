import {withStoreRequest} from "@/lib/server/store-database";
import {connection,NextResponse} from "next/server";
import {accountDatabase} from "@/lib/server/accounts";
import {catalogDatabase} from "@/lib/server/catalog-db";
export async function GET(){return withStoreRequest(async()=>{await connection();try{(await (await accountDatabase()).prepare("SELECT 1").get());(await (await catalogDatabase()).prepare("SELECT 1").get());return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});}catch{return NextResponse.json({ok:false},{status:503,headers:{"Cache-Control":"no-store"}});}});}
