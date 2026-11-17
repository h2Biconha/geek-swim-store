import { NextRequest, NextResponse } from "next/server";
import { assertOrigin, failure } from "@/lib/server/auth-http";
import { readJson, clientKey } from "@/lib/server/request-security";
import { rateLimit, AccountError } from "@/lib/server/accounts";
import { withStoreRequest } from "@/lib/server/store-database";
import { adminIdentity, ADMIN_COOKIE } from "@/lib/server/admin-auth";

const events = new Set([
  "page_view",
  "click_element",
  "view_product",
  "select_gift_profile",
  "add_to_cart",
  "add_gift_note",
  "begin_checkout",
  "popup_interaction",
  "support_ticket_opened",
  "view_gallery_photo",
  "calculate_shipping",
  "cart_reminder_shown",
  "cross_sell_add",
  "user_registered",
  "assistant_question",
]);
// Only bounded categorical fields are relayed. No identity, address, free text or session identifier.
const fields = new Set([
  "phase",
  "duration_ms",
  "scroll_depth",
  "product_id",
  "collection",
  "size",
  "quantity",
  "profile",
  "has_note",
  "note_length",
  "item_count",
  "intent",
  "popup",
  "action",
  "source",
  "fit",
  "status",
  "region",
  "photo",
]);

export async function POST(request: NextRequest) {
  return withStoreRequest(async () => {
    try {
      assertOrigin(request);
      if (
        request.cookies.get("gs_analytics_optout")?.value === "1" ||
        request.headers.get("dnt") === "1" ||
        request.headers.get("sec-gpc") === "1"
      )
        return new NextResponse(null, { status: 204 });
      const target = process.env.ANALYTICS_WEBHOOK_URL;
      if (!target) return new NextResponse(null, { status: 204 });
      if (await adminIdentity(request.cookies.get(ADMIN_COOKIE)?.value)) return new NextResponse(null, { status: 204 });
      await rateLimit("analytics:" + clientKey(request), 180);
      const body = await readJson(request, 4096);
      if (typeof body.name !== "string" || !events.has(body.name))
        throw new AccountError("Evento inválido.", 400);
      const input =
        body.data && typeof body.data === "object" && !Array.isArray(body.data)
          ? (body.data as Record<string, unknown>)
          : {};
      const data = Object.fromEntries(
        Object.entries(input).filter(
          ([key, value]) =>
            fields.has(key) &&
            (typeof value === "boolean" ||
              (typeof value === "number" && Number.isFinite(value)) ||
              (typeof value === "string" &&
                /^[\p{L}\p{N}_ .:/-]{0,100}$/u.test(value))),
        ),
      );
      const path =
        typeof body.path === "string" && /^\/[a-z0-9/_-]*$/i.test(body.path)
          ? body.path
          : "/";
      const url = new URL(target);
      if (url.protocol !== "https:") throw new Error("Analytics exige HTTPS.");
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: body.name,
          path,
          data,
          timestamp: new Date().toISOString(),
        }),
        redirect: "error",
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) return new NextResponse(null, { status: 502 });
      return new NextResponse(null, { status: 204 });
    } catch (error) {
      return failure(error);
    }
  });
}
