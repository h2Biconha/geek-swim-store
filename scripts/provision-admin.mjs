import { DatabaseSync } from "node:sqlite";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const email = process.argv[process.argv.indexOf("--email") + 1]?.trim().toLowerCase();
if (!process.argv.includes("--email") || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Use: node scripts/provision-admin.mjs --email seu@email.com");
const filename = resolve(process.env.GEEK_SWIM_CATALOG_DATABASE_PATH || ".store/catalog.sqlite");
mkdirSync(dirname(filename), { recursive: true });
const db = new DatabaseSync(filename);
db.exec("CREATE TABLE IF NOT EXISTS admin_accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at INTEGER NOT NULL)");
if (db.prepare("SELECT id FROM admin_accounts WHERE email=?").get(email)) {
  console.log("Acesso já existente. A senha foi preservada.");
} else {
  const password = randomBytes(24).toString("base64url"), salt = randomBytes(16).toString("hex");
  const hash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  const accessFile = resolve(dirname(filename), "admin-access.txt");
  writeFileSync(accessFile, `GEEK SWIM — acesso administrativo privado\n\nEndereço: /admin\nE-mail: ${email}\nSenha inicial: ${password}\n\nEntre no painel e use Trocar senha. Este arquivo não é publicado pela aplicação.\n`, { flag: "wx", mode: 0o600 });
  try { db.prepare("INSERT INTO admin_accounts VALUES(?,?,?,?)").run(randomUUID(), email, hash, Date.now()); }
  catch (error) { console.error("Não foi possível provisionar o acesso. Consulte o banco antes de repetir."); throw error; }
  console.log(`Administrador criado. Acesso inicial salvo no arquivo privado: ${accessFile}`);
}
db.close();
