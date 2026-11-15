import "server-only";
import {openStoreDatabase,type StoreDatabase} from "./store-database";
import { products } from "@/data/products";

let database: StoreDatabase | undefined;
export async function catalogDatabase() {
  if (database) return database;
  const db = await openStoreDatabase("catalog");
  (await db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS catalog_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS catalog_products(id TEXT PRIMARY KEY,slug TEXT UNIQUE NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_sessions(token_hash TEXT PRIMARY KEY,admin_id TEXT NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_attempts(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,admin_id TEXT NOT NULL,action TEXT NOT NULL,product_id TEXT,created_at INTEGER NOT NULL);
  `));
  if (!(await db.prepare("SELECT value FROM catalog_meta WHERE key='initialized'").get())) {
    (await db.exec("BEGIN IMMEDIATE"));
    try {
      const insert = db.prepare("INSERT OR IGNORE INTO catalog_products(id,slug,payload,status,created_at,updated_at) VALUES(?,?,?,'published',?,?)");
      for (const product of products) await insert.run(product.id, product.slug, JSON.stringify(product), Date.now(), Date.now());
      (await db.prepare("INSERT OR REPLACE INTO catalog_meta VALUES('initialized','1')").run());
      (await db.exec("COMMIT"));
    } catch (error) { (await db.exec("ROLLBACK")); throw error; }
  }
  database = db;
  return db;
}
