import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import "./test-server-loader.mjs";
const folder = mkdtempSync(join(tmpdir(), "gs-analytics-"));
Object.assign(process.env, {
  DATABASE_URL: "",
  GEEK_SWIM_DATABASE_PATH: join(folder, "accounts.sqlite"),
  GEEK_SWIM_SITE_ORIGIN: "https://store.example",
  ANALYTICS_WEBHOOK_URL: "https://analytics.example/events",
});
const { NextRequest } = await import("next/server.js");
const { POST } = await import("../app/api/analytics/events/route.ts");
const originalFetch = globalThis.fetch;
const sent = [];
globalThis.fetch = async (url, options) => {
  sent.push({ url, ...options });
  return new Response(null, { status: 204 });
};
function request(body, headers = {}) {
  return new NextRequest("https://store.example/api/analytics/events", {
    method: "POST",
    headers: {
      origin: "https://store.example",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
try {
  assert.equal(
    (
      await POST(
        request({
          name: "add_to_cart",
          path: "/produto/test",
          data: {
            quantity: 2,
            email: "private@example.invalid",
            name: "Customer",
            note: "secret",
          },
        }),
      )
    ).status,
    204,
  );
  assert.equal(sent.length, 1);
  assert.deepEqual(JSON.parse(sent[0].body).data, { quantity: 2 });
  assert.equal(sent[0].redirect, "error");
  assert.equal((await POST(request({ name: "arbitrary" }))).status, 400);
  assert.equal(
    (
      await POST(
        request({ name: "page_view" }, { origin: "https://other.example" }),
      )
    ).status,
    403,
  );
  for (const headers of [
    { dnt: "1" },
    { "sec-gpc": "1" },
    { cookie: "gs_analytics_optout=1" },
  ])
    assert.equal(
      (await POST(request({ name: "page_view" }, headers))).status,
      204,
    );
  assert.equal(
    sent.length,
    1,
    "Opt-out e requisições inválidas não enviam eventos.",
  );
  delete process.env.ANALYTICS_WEBHOOK_URL;
  assert.equal((await POST(request({ name: "page_view" }))).status, 204);
  assert.equal(sent.length, 1);
  console.log(
    "PASS: analytics same-origin, campos limitados, opt-out/DNT/GPC, origem e destino somente no servidor.",
  );
} finally {
  globalThis.fetch = originalFetch;
}
