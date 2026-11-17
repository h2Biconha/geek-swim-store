import {withStoreRequest} from "@/lib/server/store-database";
import { readAdminJson } from "@/lib/server/admin-json";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/server/admin-auth";
import { assertOrigin, failure } from "@/lib/server/auth-http";
import { saveCatalogProduct, archiveCatalogProduct, CATALOG_TAG } from "@/lib/server/catalog";
type Context = { params: Promise<{ id: string }> };
function refresh() { revalidateTag(CATALOG_TAG, { expire: 0 }); revalidatePath("/", "layout"); revalidatePath("/produto/[slug]", "page"); revalidatePath("/sitemap.xml"); }
export async function PATCH(request: NextRequest, context: Context) {return withStoreRequest(async()=>{
  try { assertOrigin(request); const admin = (await requireAdmin(request)), { id } = await context.params; const product = (await saveCatalogProduct(await readAdminJson(request), admin.id, id)); refresh(); return NextResponse.json({ product }, { headers: { "Cache-Control": "no-store" } }); } catch (error) { return failure(error); }
});}
export async function DELETE(request: NextRequest, context: Context) {return withStoreRequest(async()=>{
  try { assertOrigin(request); const admin = (await requireAdmin(request)), { id } = await context.params, body = await readAdminJson(request); (await archiveCatalogProduct(id, Number(body.version), admin.id)); refresh(); return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }); } catch (error) { return failure(error); }
});}
