import { Client } from "pg";
import { writeFileSync } from "node:fs";

if (!process.env.DATABASE_URL || !process.env.SUPABASE_DB_CA_BASE64)
  throw new Error(
    "Configure DATABASE_URL e o certificado no ambiente privado.",
  );
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: true,
    ca: Buffer.from(process.env.SUPABASE_DB_CA_BASE64, "base64").toString(
      "utf8",
    ),
  },
  connectionTimeoutMillis: 15000,
  statement_timeout: 30000,
});
const relationships = [
  ["sessions", "customer_id", "customers"],
  ["admin_sessions", "admin_id", "admin_accounts"],
  ["reservations", "customer_id", "customers"],
  ["oauth_identities", "customer_id", "customers"],
  ["password_resets", "customer_id", "customers"],
  ["pix_quotes", "reservation_id", "reservations"],
  ["stripe_sessions", "reservation_id", "reservations"],
  ["stripe_checkout_intents", "reservation_id", "reservations"],
  ["checkout_requests", "reservation_id", "reservations"],
  ["order_stock", "reservation_id", "reservations"],
  ["order_stock", "product_id", "catalog_products"],
  ["order_audit", "order_id", "reservations"],
];
try {
  await client.connect();
  await client.query(
    "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY",
  );
  const tables = (
    await client.query(
      "SELECT c.relname,c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='geekswim' AND c.relkind='r'",
    )
  ).rows;
  if (tables.length < 24 || tables.some((table) => !table.relrowsecurity))
    throw new Error("Tabelas esperadas ou RLS ausentes.");
  const constraints = (
    await client.query(
      "SELECT conname,contype,convalidated,condeferrable,condeferred FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='geekswim'",
    )
  ).rows;
  if (
    constraints.filter((rule) => rule.contype === "f").length < 12 ||
    constraints.some((rule) => !rule.convalidated)
  )
    throw new Error("Migração de integridade ausente ou não validada.");
  const stockRule = constraints.find(
    (rule) => rule.conname === "order_stock_order_fk",
  );
  if (!stockRule?.condeferrable || !stockRule.condeferred)
    throw new Error(
      "A reserva de estoque deve validar a referência no commit.",
    );
  for (const [table, column, parent] of relationships) {
    const {
      rows: [{ n }],
    } = await client.query(
      `SELECT count(*) AS n FROM geekswim.${table} child LEFT JOIN geekswim.${parent} parent ON child.${column}=parent.id WHERE parent.id IS NULL`,
    );
    if (Number(n)) throw new Error("Referência órfã em " + table);
  }
  for (const table of [
    "pix_quotes",
    "stripe_sessions",
    "stripe_checkout_intents",
    "checkout_requests",
  ]) {
    const {
      rows: [{ n }],
    } = await client.query(
      `SELECT count(*) AS n FROM geekswim.${table} child JOIN geekswim.reservations parent ON child.reservation_id=parent.id WHERE child.customer_id<>parent.customer_id`,
    );
    if (Number(n)) throw new Error("Propriedade divergente em " + table);
  }
  for (const [table, column] of [
    ["customers", "profile"],
    ["catalog_products", "payload"],
    ["reservations", "payload"],
    ["pix_quotes", "payload"],
    ["stripe_checkout_intents", "payload"],
    ["automation_outbox", "payload"],
  ]) {
    const {
      rows: [{ n }],
    } = await client.query(
      `SELECT count(*) AS n FROM geekswim.${table} WHERE NOT (${column} IS JSON OBJECT)`,
    );
    if (Number(n)) throw new Error("JSON inválido em " + table);
  }
  const grants = await client.query(
    "SELECT grantee FROM information_schema.role_table_grants WHERE table_schema='geekswim' AND grantee IN ('PUBLIC','anon','authenticated')",
  );
  if (grants.rowCount) throw new Error("Permissão pública inesperada.");
  await client.query("COMMIT");
  const report = {
    checkedAt: new Date().toISOString(),
    tables: tables.length,
    rowLevelSecurity: true,
    foreignKeys: constraints.filter((rule) => rule.contype === "f").length,
    orphanRecords: 0,
    ownershipMismatches: 0,
    validJson: true,
    publicTableGrants: 0,
    tlsVerified: true,
  };
  if (process.env.GEEK_SWIM_DB_REPORT_PATH)
    writeFileSync(
      process.env.GEEK_SWIM_DB_REPORT_PATH,
      JSON.stringify(report, null, 2),
    );
  console.log(JSON.stringify(report));
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(
    "Integridade não aprovada:",
    error instanceof Error &&
      /^(Tabelas|Migração|A reserva|Referência|Propriedade|JSON|Permissão)/.test(
        error.message,
      )
      ? error.message
      : "Confira conexão e permissões; valores privados foram omitidos.",
  );
  process.exitCode = 1;
} finally {
  await client.end();
}
