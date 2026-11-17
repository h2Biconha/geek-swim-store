import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve, join, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
const root = resolve(".next");
mkdirSync(root, { recursive: true });
const isolated = mkdtempSync(join(root, "tests-"));
const data = mkdtempSync(join(tmpdir(), "geek-swim-suite-"));
delete process.env.FIXED_SHIPPING_LIVE;
try {
  const buildDir = relative(process.cwd(), isolated);
  const env = {
    ...process.env,
    NEXT_BUILD_DIR: buildDir,
    DATABASE_URL: "",
    NETLIFY: "false",
    GEEK_SWIM_TRUST_PROXY: "false",
    GEEK_SWIM_SECURE_COOKIE: "false",
    AUTH_BASE_URL: "",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    APPLE_CLIENT_ID: "",
    STRIPE_SECRET_KEY: "",
    STRIPE_WEBHOOK_SECRET: "",
    STRIPE_MODE: "test",
    STRIPE_PAYMENTS_ENABLED: "false",
    NEXT_PUBLIC_CHECKOUT_MODE: "",
    ANALYTICS_WEBHOOK_URL: "",
    GEEK_SWIM_EMAIL_FROM: "",
    GEEK_SWIM_UPLOADS_PROVIDER: "local",
    RESEND_API_KEY: "",
    N8N_WEBHOOK_URL: "",
    N8N_WEBHOOK_TOKEN: "",
    GEEK_SWIM_OPERATIONS_TOKEN: "",
    CORREIOS_API_TOKEN: "",
    CORREIOS_USER: "",
    CORREIOS_API_PASSWORD: "",
    CORREIOS_POSTING_CARD: "",
    GEEK_SWIM_DATABASE_PATH: join(data, "accounts.sqlite"),
    GEEK_SWIM_CATALOG_DATABASE_PATH: join(data, "catalog.sqlite"),
    OPENAI_API_KEY: "",
  };
  for (const key of ["AUTH", "SOCIAL", "PIX", "ADMIN", "NOVA", "STRIPE"])
    env[key + "_TEST_BUILD_DIR"] = buildDir;
  const build = spawnSync(
    process.execPath,
    ["node_modules/next/dist/bin/next", "build"],
    { stdio: "inherit", windowsHide: true, env },
  );
  if (build.error) throw build.error;
  if (build.status !== 0)
    throw new Error("Falha ao compilar o build isolado dos testes.");
  for (const name of [
    "configuration",
    "analytics",
    "cart",
    "size-charts",
    "oidc",
    "auth",
    "social",
    "pix",
    "admin",
    "nova",
    "stripe",
    "expiry",
    "operations",
    "shipping",
    "fixed-shipping",
  ]) {
    const r = spawnSync(process.execPath, [`scripts/check-${name}.mjs`], {
      stdio: "inherit",
      windowsHide: true,
      env,
    });
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error(`Falha na suíte ${name}: ${r.status}`);
  }
} finally {
  const child = relative(root, isolated);
  if (child && !child.startsWith("..") && !isAbsolute(child))
    rmSync(isolated, { recursive: true, force: true });
  const config = JSON.parse(
    readFileSync("tsconfig.json", "utf8").replace(/^\uFEFF/, ""),
  );
  config.include = config.include.filter(
    (path) =>
      !path.startsWith(
        relative(process.cwd(), isolated).replaceAll("\\", "/") + "/",
      ),
  );
  writeFileSync("tsconfig.json", JSON.stringify(config, null, 2) + "\n");
}
