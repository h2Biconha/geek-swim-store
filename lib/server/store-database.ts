import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, type PoolClient } from "pg";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
type Row = Record<string, unknown>;
type Context = { client?: PoolClient; transaction?: boolean };
const context = new AsyncLocalStorage<Context>();
let pool: Pool | undefined,
  localQueue = Promise.resolve();
export const cloudDatabase = () => Boolean(process.env.DATABASE_URL);
export function postgresPool() {
  const configured = Number(process.env.GEEK_SWIM_DB_POOL_MAX || 3);
  const max =
    Number.isInteger(configured) && configured >= 1 && configured <= 10
      ? configured
      : 3;
  if (!pool)
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 20000,
      statement_timeout: 20000,
      ssl: {
        rejectUnauthorized: true,
        ...(process.env.SUPABASE_DB_CA_BASE64
          ? {
              ca: Buffer.from(
                process.env.SUPABASE_DB_CA_BASE64,
                "base64",
              ).toString("utf8"),
            }
          : {}),
      },
    });
  return pool;
}
export async function withStoreRequest<T>(fn: () => Promise<T>): Promise<T> {
  if (context.getStore()) return fn();
  let release: (() => void) | undefined;
  if (!cloudDatabase()) {
    const previous = localQueue;
    localQueue = new Promise<void>((r) => {
      release = r;
    });
    await previous;
  }
  const scope: Context = {};
  try {
    return await context.run(scope, fn);
  } finally {
    if (scope.client) {
      if (scope.transaction)
        await scope.client.query("ROLLBACK").catch(() => {});
      scope.client.release();
    }
    release?.();
  }
}
const tables = [
  "catalog_meta",
  "catalog_products",
  "admin_accounts",
  "admin_sessions",
  "admin_attempts",
  "admin_audit",
  "customers",
  "sessions",
  "attempts",
  "reservations",
  "oauth_transactions",
  "oauth_pending",
  "oauth_identities",
  "pix_quotes",
  "order_stock",
  "checkout_requests",
  "order_audit",
  "product_views",
  "stripe_sessions",
  "stripe_events",
  "automation_outbox",
  "password_resets",
  "operational_jobs",
  "stripe_checkout_intents",
];
export function postgresSql(input: string) {
  let sql = input;
  sql = sql.replace(
    /json_extract\((\w+),'\$\.([a-zA-Z]+)'\)/g,
    "($1::jsonb->>'$2')",
  );
  const ignore = /^INSERT OR IGNORE /i.test(sql);
  sql = sql.replace(/^INSERT OR IGNORE /i, "INSERT ");
  if (ignore) sql += " ON CONFLICT DO NOTHING";
  if (/^INSERT OR REPLACE INTO catalog_meta/i.test(sql))
    sql =
      sql.replace(/^INSERT OR REPLACE /i, "INSERT ") +
      " ON CONFLICT(key) DO UPDATE SET value=excluded.value";
  // Tokenize quoted SQL literals so question marks and table names inside them stay untouched.
  let index = 0;
  sql = sql
    .split(/('(?:''|[^'])*')/g)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/\b(?:inventory|main)\./g, "")
            .replace(/\?/g, () => "$" + ++index)
            .replace(
              new RegExp(
                "\\b(FROM|JOIN|INTO|UPDATE)\\s+(" + tables.join("|") + ")\\b",
                "gi",
              ),
              "$1 geekswim.$2",
            ),
    )
    .join("");
  return sql;
}
export class StoreDatabase {
  constructor(
    readonly kind: "accounts" | "catalog",
    private local?: DatabaseSync,
  ) {}
  prepare(sql: string) {
    return {
      all: (...args: SQLInputValue[]) => this.query(sql, args),
      get: async (...args: SQLInputValue[]) => (await this.query(sql, args))[0],
      run: async (...args: SQLInputValue[]) => {
        if (this.local) return this.local.prepare(sql).run(...args);
        const result = await this.pgQuery(sql, args);
        return { changes: result.rowCount || 0, lastInsertRowid: 0 };
      },
    };
  }
  private async pgQuery(sql: string, args: SQLInputValue[] = []) {
    try {
      return await (context.getStore()?.client || postgresPool()).query(
        postgresSql(sql),
        args,
      );
    } catch (error) {
      if (error && typeof error === "object" && "code" in error) {
        console.error("Database operation failed", {
          code: error.code,
          operation: sql.split(/\s+/)[0],
        });
        if (error.code === "23505") throw Error("UNIQUE constraint failed");
      }
      throw error;
    }
  }
  async query(sql: string, args: SQLInputValue[] = []): Promise<Row[]> {
    if (this.local) return this.local.prepare(sql).all(...args);
    return (await this.pgQuery(sql, args)).rows;
  }
  async exec(sql: string) {
    if (this.local) {
      this.local.exec(sql);
      return;
    }
    if (/^(?:PRAGMA|CREATE TABLE|CREATE INDEX)/i.test(sql.trim())) return; // Cloud schema is applied explicitly during migrations.
    if (/^BEGIN/i.test(sql)) {
      const scope = context.getStore();
      if (!scope) throw Error("Transaction requires request context");
      if (scope.transaction) throw Error("Nested transaction");
      scope.client = await postgresPool().connect();
      try {
        await scope.client.query("BEGIN");
        scope.transaction = true;
        await scope.client.query("SET LOCAL lock_timeout = '5s'");
        await scope.client.query(
          "SET LOCAL idle_in_transaction_session_timeout = '20s'",
        );
        await scope.client.query("SELECT pg_advisory_xact_lock(73325701)");
      } catch (e) {
        await scope.client.query("ROLLBACK").catch(() => {});
        scope.transaction = false;
        scope.client.release();
        scope.client = undefined;
        throw e;
      }
      return;
    }
    if (/^(COMMIT|ROLLBACK)$/i.test(sql.trim())) {
      const scope = context.getStore();
      if (!scope?.client) throw Error("Missing transaction");
      try {
        await scope.client.query(sql);
      } finally {
        scope.transaction = false;
        scope.client.release();
        scope.client = undefined;
      }
      return;
    }
    await this.pgQuery(sql);
  }
}
export async function openStoreDatabase(kind: "accounts" | "catalog") {
  if (cloudDatabase()) return new StoreDatabase(kind);
  const { DatabaseSync } = await import("node:sqlite");
  const filename = resolve(
    kind === "catalog"
      ? process.env.GEEK_SWIM_CATALOG_DATABASE_PATH || ".store/catalog.sqlite"
      : process.env.GEEK_SWIM_DATABASE_PATH || ".store/geek-swim.sqlite",
  );
  mkdirSync(dirname(filename), { recursive: true });
  return new StoreDatabase(kind, new DatabaseSync(filename, { timeout: 5000 }));
}
