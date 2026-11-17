import assert from "node:assert/strict";
import { validateEnvironment } from "../lib/server/environment.ts";

validateEnvironment({});
validateEnvironment({ GEEK_SWIM_SHIPPING_MODE: "fixed" });
assert.throws(
  () => validateEnvironment({ GEEK_SWIM_SHIPPING_MODE: "correios" }),
  /CORREIOS_USER/,
);
assert.throws(
  () => validateEnvironment({ STRIPE_PAYMENTS_ENABLED: "true" }),
  /STRIPE_SECRET_KEY/,
);
assert.throws(
  () => validateEnvironment({ GEEK_SWIM_UPLOADS_PROVIDER: "supabase" }),
  /DATABASE_URL/,
);
assert.throws(
  () => validateEnvironment({ ANALYTICS_WEBHOOK_URL: "http://localhost:9999" }),
  /ANALYTICS_WEBHOOK_URL/,
);
assert.throws(
  () =>
    validateEnvironment({
      GEEK_SWIM_SITE_ORIGIN: "https://store.example/path",
    }),
  /GEEK_SWIM_SITE_ORIGIN/,
);
assert.throws(
  () => validateEnvironment({ RESEND_API_KEY: "private-fixture" }),
  (error) =>
    !error.message.includes("private-fixture") &&
    error.message.includes("GEEK_SWIM_EMAIL_FROM"),
);
console.log(
  "Configuração: modos, dependências, URLs e proteção dos segredos OK.",
);
