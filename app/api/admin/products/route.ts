import {withStoreRequest} from "@/lib/server/store-database";
import {cleanupExpiredOrders} from "@/lib/server/accounts";
import { readAdminJson } from "@/lib/server/admin-json";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/admin-auth";
import { assertOrigin, failure } from "@/lib/server/auth-http";
import { readCatalog, saveCatalogProduct, CATALOG_TAG } from "@/lib/server/catalog";
export async function GET(request: NextRequest) {return withStoreRequest(async()=>{
  try { (await requireAdmin(request)); (await cleanupExpiredOrders());return NextResponse.json({ products: (await readCatalog(true)) }, { headers: { "Cache-Control": "no-store" } }); } catch (error) { return failure(error); }
});}
export async function POST(request: NextRequest) {return withStoreRequest(async()=>{
  try { assertOrigin(request); const admin = (await requireAdmin(request)); const product = (await saveCatalogProduct(await readAdminJson(request), admin.id)); revalidateTag(CATALOG_TAG, { expire: 0 }); revalidatePath("/", "layout"); revalidatePath("/produto/[slug]", "page"); revalidatePath("/sitemap.xml"); return NextResponse.json({ product }, { status: 201, headers: { "Cache-Control": "no-store" } }); } catch (error) { return failure(error); }
});}
