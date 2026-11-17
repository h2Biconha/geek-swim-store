type Environment = Record<string, string | undefined>;

// Report names only: configuration errors must never print secret values.
export function validateEnvironment(env: Environment = process.env) {
  const errors: string[] = [];
  const requireKeys = (...keys: string[]) => {
    for (const key of keys)
      if (!env[key]?.trim()) errors.push(`${key} ausente`);
  };
  const choice = (key: string, values: string[]) => {
    if (env[key] && !values.includes(env[key]!)) errors.push(`${key} inválido`);
  };
  choice("GEEK_SWIM_SHIPPING_MODE", ["fixed", "correios"]);
  choice("GEEK_SWIM_UPLOADS_PROVIDER", ["local", "supabase"]);
  choice("STRIPE_MODE", ["test", "live"]);
  choice("NEXT_PUBLIC_CHECKOUT_MODE", ["reservation", "stripe"]);
  for (const key of [
    "GEEK_SWIM_FREE_SHIPPING",
    "GEEK_SWIM_SECURE_COOKIE",
    "GEEK_SWIM_TRUST_PROXY",
    "STRIPE_PAYMENTS_ENABLED",
  ])
    choice(key, ["true", "false"]);
  for (const key of [
    "GEEK_SWIM_SITE_ORIGIN",
    "AUTH_BASE_URL",
    "SUPABASE_URL",
    "N8N_WEBHOOK_URL",
    "ANALYTICS_WEBHOOK_URL",
  ]) {
    if (!env[key]) continue;
    try {
      const url = new URL(env[key]!);
      const local = ["localhost", "127.0.0.1"].includes(url.hostname);
      if (
        url.username ||
        url.password ||
        (url.protocol !== "https:" &&
          !(
            local &&
            url.protocol === "http:" &&
            key !== "ANALYTICS_WEBHOOK_URL"
          ))
      )
        throw new Error();
      if (
        ["GEEK_SWIM_SITE_ORIGIN", "AUTH_BASE_URL"].includes(key) &&
        (url.pathname !== "/" || url.search || url.hash)
      )
        throw new Error();
    } catch {
      errors.push(`${key} URL inválida`);
    }
  }
  if (env.DATABASE_URL) {
    try {
      if (
        !["postgres:", "postgresql:"].includes(
          new URL(env.DATABASE_URL).protocol,
        )
      )
        throw new Error();
    } catch {
      errors.push("DATABASE_URL inválido");
    }
  }
  if (env.GEEK_SWIM_UPLOADS_PROVIDER === "supabase")
    requireKeys(
      "DATABASE_URL",
      "SUPABASE_URL",
      "SUPABASE_SERVICE_ROLE_KEY",
      "SUPABASE_STORAGE_BUCKET",
    );
  if (env.NETLIFY === "true" && env.CONTEXT === "production")
    requireKeys("GEEK_SWIM_SITE_ORIGIN", "DATABASE_URL");
  if (env.STRIPE_PAYMENTS_ENABLED === "true")
    requireKeys("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_MODE");
  if (env.GEEK_SWIM_SHIPPING_MODE === "correios" && !env.CORREIOS_API_TOKEN)
    requireKeys(
      "CORREIOS_USER",
      "CORREIOS_API_PASSWORD",
      "CORREIOS_POSTING_CARD",
    );
  if (Boolean(env.CORREIOS_CONTRACT) !== Boolean(env.CORREIOS_REGIONAL))
    errors.push("CORREIOS_CONTRACT e CORREIOS_REGIONAL devem estar juntos");
  if (env.RESEND_API_KEY || env.GEEK_SWIM_EMAIL_FROM)
    requireKeys("RESEND_API_KEY", "GEEK_SWIM_EMAIL_FROM");
  if (env.N8N_WEBHOOK_URL || env.N8N_WEBHOOK_TOKEN)
    requireKeys(
      "N8N_WEBHOOK_URL",
      "N8N_WEBHOOK_TOKEN",
      "GEEK_SWIM_OPERATIONS_TOKEN",
    );
  if (env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_SECRET)
    requireKeys("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "AUTH_BASE_URL");
  if (env.APPLE_CLIENT_ID)
    requireKeys(
      "APPLE_TEAM_ID",
      "APPLE_KEY_ID",
      "APPLE_PRIVATE_KEY",
      "AUTH_BASE_URL",
    );
  if (errors.length)
    throw new Error(
      `Configuração incompleta: ${errors.join("; ")}. Consulte .env.example.`,
    );
}
