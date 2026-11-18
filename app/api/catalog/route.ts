import {withStoreRequest} from "@/lib/server/store-database";
import {cleanupExpiredOrders} from "@/lib/server/accounts";
import {NextResponse} from "next/server";
import {connection} from "next/server";
import {readCatalog,isStorefrontProduct} from "@/lib/server/catalog";
import {solarGallery} from "@/lib/solar-gallery";
export async function GET(){return withStoreRequest(async()=>{
  await connection();(await cleanupExpiredOrders());
  const products=(await readCatalog()).filter(isStorefrontProduct).map(solarGallery).map(({status,version,createdAt,updatedAt,...product})=>{void status;void version;void createdAt;void updatedAt;return product;});
  return NextResponse.json({products},{headers:{"Cache-Control":"no-store"}});
});}
