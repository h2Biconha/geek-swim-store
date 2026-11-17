import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import sharp from "sharp";

const folder = mkdtempSync(join(tmpdir(), "geekswim-browser-"));
const env = {
  ...process.env,
  NEXT_BUILD_DIR: ".next/browser-tests",
  DATABASE_URL: "",
  NETLIFY: "false",
  GEEK_SWIM_TRUST_PROXY: "false",
  GEEK_SWIM_UPLOADS_PROVIDER: "local",
  GEEK_SWIM_UPLOADS_PATH: join(folder, "uploads"),
  GEEK_SWIM_SITE_ORIGIN: "http://127.0.0.1:3048",
  AUTH_BASE_URL: "",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  APPLE_CLIENT_ID: "",
  GEEK_SWIM_SECURE_COOKIE: "false",
  GEEK_SWIM_DATABASE_PATH: join(folder, "accounts.sqlite"),
  GEEK_SWIM_CATALOG_DATABASE_PATH: join(folder, "catalog.sqlite"),
  GEEK_SWIM_FREE_SHIPPING: "true",
  GEEK_SWIM_SHIPPING_MODE: "fixed",
  NEXT_PUBLIC_CHECKOUT_MODE: "stripe",
  STRIPE_PAYMENTS_ENABLED: "false",
  OPENAI_API_KEY: "",
  RESEND_API_KEY: "",
  GEEK_SWIM_EMAIL_FROM: "",
  N8N_WEBHOOK_URL: "",
  N8N_WEBHOOK_TOKEN: "",
  ANALYTICS_WEBHOOK_URL: "",
};
Object.assign(process.env, env);
await import("./test-server-loader.mjs");
const { withStoreRequest } = await import("../lib/server/store-database.ts");
const { readCatalog, saveCatalogProduct } =
  await import("../lib/server/catalog.ts");
const { saveMedia } = await import("../lib/server/media-storage.ts");
const galleryImages = [];
for (let index = 0; index < 6; index++) {
  const name = `00000000-0000-4000-8000-00000000000${index}.webp`;
  const source = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200" fill="#ede5d8"/><path d="M160 260 300 190H500L640 260 720 500 590 560 580 1050H220L210 560 80 500Z" fill="${["#22324a", "#416150", "#70485a", "#22324a", "#416150", "#70485a"][index]}"/><circle cx="400" cy="600" r="110" fill="#edb85b"/></svg>`);
  await saveMedia(name, await sharp(source).webp().toBuffer());
  galleryImages.push(`/media/${name}`);
}
await withStoreRequest(async () => {
  const product = (await readCatalog()).find((item) => item.id === "gs-001");
  await saveCatalogProduct(
    { ...product, priceCents: 12990, stock: 10, images: galleryImages, imageLabels: ["Frente no modelo — simulação", "Costas no modelo — simulação", "Frente — assinatura", "Costas — arte", "Vista lateral", "Vista lateral oposta"] },
    "browser-fixture",
    product.id,
  );
});
const build=spawnSync(process.execPath,["node_modules/next/dist/bin/next","build"],{env,stdio:"inherit",windowsHide:true});
if(build.error)throw build.error;
if(build.status!==0)throw new Error("Falha no build do navegador.");
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3048",
  ],
  { env, stdio: "inherit", windowsHide: true },
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => {
    server.kill(signal);
  });
server.on("exit", (code) => {
  process.exitCode = code || 0;
});
