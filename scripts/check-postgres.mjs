import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

const target = process.env.GEEK_SWIM_TEST_DATABASE_URL;
if (
  !target ||
  !["127.0.0.1", "localhost", "[::1]"].includes(new URL(target).hostname)
) {
  throw new Error(
    "Este teste exige um PostgreSQL descartável em loopback; produção é recusada.",
  );
}
if (!process.env.SUPABASE_DB_CA_BASE64)
  throw new Error("Configure o certificado do PostgreSQL de teste.");
Object.assign(process.env, {
  DATABASE_URL: target,
  GEEK_SWIM_UPLOADS_PROVIDER: "local",
  GEEK_SWIM_FREE_SHIPPING: "false",
  GEEK_SWIM_SHIPPING_MODE: "fixed",
  STRIPE_PAYMENTS_ENABLED: "false",
  NEXT_PUBLIC_CHECKOUT_MODE: "reservation",
});
await import("./test-server-loader.mjs");
const { withStoreRequest, postgresPool } =
  await import("../lib/server/store-database.ts");
const {
  accountDatabase,
  registerAccount,
  saveReservation,
  accountReservations,
  customerOrder,
  createSession,
  sessionProfile,
  loginAccount,
  updateProfile,
  rateLimit,
} = await import("../lib/server/accounts.ts");
const { readCatalog, saveCatalogProduct } =
  await import("../lib/server/catalog.ts");
const { autoReleaseCheckoutPayment, customerQuote } =
  await import("../lib/server/pix-quotes.ts");
const { transitionOrder } = await import("../lib/server/order-lifecycle.ts");
const address = {
  cep: "01001-000",
  street: "Praça da Sé",
  number: "1",
  neighborhood: "Sé",
  city: "São Paulo",
  state: "SP",
};

if (process.env.GEEK_SWIM_PG_RELOAD_FIXTURE) {
  try {
    const fixture = JSON.parse(process.env.GEEK_SWIM_PG_RELOAD_FIXTURE);
    await withStoreRequest(async () => {
      const profile = await sessionProfile(fixture.token);
      assert.equal(profile?.id, fixture.customerId);
      assert.equal(profile?.name, "Teste PostgreSQL atualizado");
      const order = await customerOrder(fixture.orderId, fixture.customerId);
      assert.equal(order.shipping.priceCents, 2500);
      assert.equal(
        (await customerQuote(order.id, profile.id)).totalCents,
        12500,
      );
    });
    console.log("PASS: sessão, pedido e total persistiram em outro processo.");
  } finally {
    await postgresPool().end();
  }
  process.exit(0);
}

const client = new Client({
  connectionString: target,
  ssl: {
    rejectUnauthorized: true,
    ca: Buffer.from(process.env.SUPABASE_DB_CA_BASE64, "base64").toString(
      "utf8",
    ),
  },
});
try {
  await client.connect();
  for (let repeat = 0; repeat < 2; repeat++)
    await client.query(
      readFileSync("infra/supabase/003-integrity.sql", "utf8"),
    );
  const rules = await client.query(
    "SELECT count(*)::int AS n FROM pg_constraint JOIN pg_namespace n ON n.oid=connamespace WHERE n.nspname='geekswim' AND contype='f'",
  );
  assert.equal(rules.rows[0].n, 12);
  const suffix = randomUUID().slice(0, 8);
  let cpf = String(Math.floor(100000000 + Math.random() * 899999999));
  for (let position = 9; position < 11; position++) {
    let sum = 0;
    for (let i = 0; i < position; i++)
      sum += Number(cpf[i]) * (position + 1 - i);
    const rest = sum % 11;
    cpf += rest < 2 ? 0 : 11 - rest;
  }
  const fixture = await withStoreRequest(async () => {
    const customer = await registerAccount(
      {
        name: "Teste PostgreSQL",
        email: `pg-${suffix}@example.invalid`,
        cpf,
        whatsapp: "11999999999",
        address,
      },
      "Somente-para-teste-2026!",
    );
    assert.equal(
      (await loginAccount(customer.email, "Somente-para-teste-2026!")).id,
      customer.id,
    );
    await assert.rejects(
      () => loginAccount(customer.email, "senha incorreta"),
      (error) => error.status === 401,
    );
    await updateProfile(customer.id, {
      ...customer,
      name: "Teste PostgreSQL atualizado",
    });
    await rateLimit("postgres-test:" + suffix, 2);
    await rateLimit("postgres-test:" + suffix, 2);
    await assert.rejects(
      () => rateLimit("postgres-test:" + suffix, 2),
      (error) => error.status === 429,
    );
    const product = await saveCatalogProduct(
      {
        name: "Produto de teste PostgreSQL",
        slug: "teste-pg-" + suffix,
        description:
          "Produto sintético para testar persistência, transações e estoque.",
        sizes: ["M"],
        stock: 1,
        priceCents: 10000,
        status: "published",
        visual: "tee",
      },
      "postgres-test",
    );
    return {
      customerId: customer.id,
      productId: product.id,
      token: await createSession(customer.id),
    };
  });
  const shipping = {
    provider: "fixed",
    code: "PAC",
    name: "PAC",
    priceCents: 2500,
    state: "SP",
    tableVersion: "postgres-test",
    postalCode: "01001000",
    transitDays: 5,
    productionMinDays: 5,
    productionMaxDays: 8,
  };
  const input = {
    intent: "Teste de persistência",
    deliveryAddress: address,
    items: [
      {
        productId: fixture.productId,
        name: "Nome adulterado",
        size: "M",
        quantity: 1,
        unitPriceCents: 1,
      },
    ],
  };
  const keys = [randomUUID(), randomUUID()];
  const attempts = await Promise.allSettled(
    keys.map((requestKey) =>
      withStoreRequest(() =>
        saveReservation(fixture.customerId, { ...input, requestKey }, shipping),
      ),
    ),
  );
  assert.equal(
    attempts.filter((result) => result.status === "fulfilled").length,
    1,
    "A última unidade só pode ser reservada uma vez.",
  );
  assert.equal(
    attempts.filter(
      (result) => result.status === "rejected" && result.reason.status === 409,
    ).length,
    1,
  );
  const winner = attempts.findIndex((result) => result.status === "fulfilled");
  fixture.orderId = attempts[winner].value.id;
  await withStoreRequest(async () => {
    const replay = await saveReservation(
      fixture.customerId,
      { ...input, requestKey: keys[winner] },
      shipping,
    );
    assert.equal(replay.id, fixture.orderId);
    assert.equal((await accountReservations(fixture.customerId)).length, 1);
    assert.equal(
      (await autoReleaseCheckoutPayment(fixture.orderId, fixture.customerId))
        .totalCents,
      12500,
      "Preço do catálogo substitui o valor adulterado.",
    );
    assert.equal(
      (await autoReleaseCheckoutPayment(fixture.orderId, fixture.customerId))
        .totalCents,
      12500,
    );
  });
  const reload = spawnSync(process.execPath, ["scripts/check-postgres.mjs"], {
    env: {
      ...process.env,
      GEEK_SWIM_PG_RELOAD_FIXTURE: JSON.stringify(fixture),
    },
    stdio: "inherit",
    windowsHide: true,
  });
  assert.equal(
    reload.status,
    0,
    "Os dados precisam sobreviver a outro processo.",
  );
  await client.query("BEGIN");
  await assert.rejects(
    () =>
      client.query(
        "UPDATE geekswim.pix_quotes SET customer_id=$2 WHERE reservation_id=$1",
        [fixture.orderId, "nonexistent-customer"],
      ),
    (error) => error.code === "23503",
  );
  await client.query("ROLLBACK");
  await withStoreRequest(async () => {
    const db = await accountDatabase();
    await transitionOrder(
      db,
      fixture.orderId,
      "cancelled",
      "postgres-test",
      fixture.customerId,
    );
    assert.equal(
      (await customerOrder(fixture.orderId, fixture.customerId)).status,
      "cancelled",
    );
    assert.equal(
      (await readCatalog()).find((product) => product.id === fixture.productId)
        .stock,
      1,
    );
  });
  await assert.rejects(
    () =>
      withStoreRequest(async () => {
        const db = await accountDatabase();
        await db.exec("BEGIN IMMEDIATE");
        await db
          .prepare("UPDATE catalog_products SET status='archived' WHERE id=?")
          .run(fixture.productId);
        throw new Error("rollback-fixture");
      }),
    /rollback-fixture/,
  );
  await withStoreRequest(async () => {
    assert(
      (await readCatalog()).some((product) => product.id === fixture.productId),
    );
  });
  await withStoreRequest(async () => {
    Object.assign(process.env, {
      NEXT_PUBLIC_CHECKOUT_MODE: "stripe",
      STRIPE_PAYMENTS_ENABLED: "true",
      STRIPE_MODE: "test",
      STRIPE_SECRET_KEY: "sk_test_fixture",
      STRIPE_WEBHOOK_SECRET: "whsec_fixture",
      GEEK_SWIM_SITE_ORIGIN: "https://shop.example.invalid",
    });
    const {
      createStripeCheckout,
      reconcileStripePayment,
      recordStripePayment,
    } = await import("../lib/server/stripe-payments.ts");
    const order = await saveReservation(
      fixture.customerId,
      { ...input, requestKey: randomUUID() },
      shipping,
    );
    await autoReleaseCheckoutPayment(order.id, fixture.customerId);
    let session,
      creates = 0;
    const provider = {
      checkout: {
        sessions: {
          create: async (params) => {
            creates++;
            session = {
              id: "cs_postgres_" + suffix,
              client_reference_id: order.id,
              metadata: params.metadata,
              mode: "payment",
              currency: "brl",
              amount_total: 12500,
              livemode: false,
              status: "open",
              payment_status: "unpaid",
              expires_at: params.expires_at,
              url: "https://checkout.stripe.com/c/pay/postgres-fixture",
            };
            return session;
          },
          retrieve: async () => session,
        },
      },
    };
    await createStripeCheckout(order.id, fixture.customerId, provider);
    await createStripeCheckout(order.id, fixture.customerId, provider);
    assert.equal(creates, 1);
    session = { ...session, status: "complete", payment_status: "paid" };
    assert.equal(
      (await reconcileStripePayment(order.id, fixture.customerId, provider))
        .order.status,
      "paid",
    );
    await recordStripePayment(session, "evt_postgres_" + suffix);
    const db = await accountDatabase();
    assert.equal(
      Number(
        (
          await db
            .prepare(
              "SELECT COUNT(*) n FROM order_audit WHERE order_id=? AND action='paid'",
            )
            .get(order.id)
        ).n,
      ),
      1,
    );
    assert.equal(
      Number(
        (
          await db
            .prepare("SELECT COUNT(*) n FROM automation_outbox WHERE id=?")
            .get("stripe-paid-" + session.id)
        ).n,
      ),
      1,
    );
  });
  const report = {
    checkedAt: new Date().toISOString(),
    database: "isolated-loopback-postgresql",
    tlsVerified: true,
    foreignKeys: 12,
    concurrentStock: true,
    idempotency: true,
    separateProcessPersistence: true,
    ownership: true,
    cancellationRestoresStock: true,
    rollback: true,
    stripePersistence: true,
    stripeProvider: "simulated",
    productionChanged: false,
  };
  if (process.env.GEEK_SWIM_PG_REPORT_PATH)
    writeFileSync(
      process.env.GEEK_SWIM_PG_REPORT_PATH,
      JSON.stringify(report, null, 2),
    );
  console.log(
    "PASS: PostgreSQL real, migração idempotente, vínculos, concorrência, repetição, persistência após reinício, cancelamento e rollback.",
  );
} finally {
  await client.end();
  await postgresPool().end();
}
