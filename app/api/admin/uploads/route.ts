import {withStoreRequest} from "@/lib/server/store-database";
import { readBody } from "@/lib/server/request-security";
import { rateLimit } from "@/lib/server/accounts";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import {saveMedia} from "@/lib/server/media-storage";
import { requireAdmin } from "@/lib/server/admin-auth";
import { assertOrigin, failure } from "@/lib/server/auth-http";
import { AccountError } from "@/lib/server/errors";
export async function POST(request: NextRequest) {return withStoreRequest(async()=>{
  try {
    assertOrigin(request); const admin = (await requireAdmin(request)); (await rateLimit("admin-upload:" + admin.id, 60));
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) throw new AccountError("Use envio de arquivo multipart.", 415);
    if (Number(request.headers.get("content-length") || 0) > 6 * 1024 * 1024) throw new AccountError("Envie uma imagem de até 5 MB.", 413);
    const file = (await new Response(new Uint8Array(await readBody(request,6 * 1024 * 1024)), { headers: { "Content-Type": request.headers.get("content-type") || "" } }).formData()).get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) throw new AccountError("Envie uma imagem de até 5 MB.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new AccountError("Use JPG, PNG ou WebP.");
    let image: Buffer;
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 20000000, animated: false });
      const meta = await source.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format || "")) throw new Error("Invalid format");
      image = await source.rotate().resize({ width: 3840, height: 3840, fit: "inside", withoutEnlargement: true }).webp({ lossless: true, effort: 4 }).toBuffer();
    } catch { throw new AccountError("Não foi possível ler esta imagem. Use um JPG, PNG ou WebP válido."); }
    const name = `${randomUUID()}.webp`;
    await saveMedia(name,image);
    return NextResponse.json({ url: `/media/${name}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
});}
