import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest, NextResponse } from "next/server";
import { catalogDatabase } from "./catalog-db";
import { AccountError } from "./errors";

const derive = promisify(scrypt);
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const ADMIN_COOKIE = "geek_swim_admin";
export async function adminIdentity(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = (await (await catalogDatabase()).prepare("SELECT a.id,a.email FROM admin_accounts a JOIN admin_sessions s ON s.admin_id=a.id WHERE s.token_hash=? AND s.expires_at>?").get(digest(token), Date.now()));
  return row ? { id: String(row.id), email: String(row.email) } : null;
}
export async function requireAdmin(request: NextRequest) {
  const admin = (await adminIdentity(request.cookies.get(ADMIN_COOKIE)?.value));
  if (!admin) throw new AccountError("Acesso administrativo necessário.", 401);
  return admin;
}
export async function loginAdmin(email: unknown, password: unknown, address: string) {
  const db = (await catalogDatabase());
  const normalized = typeof email === "string" ? email.trim().toLowerCase().slice(0, 150) : "";
  const now = Date.now();
  (await db.prepare("DELETE FROM admin_attempts WHERE expires_at<?").run(now));
  for (const identifier of [`address:${address}`, `email:${normalized}`]) {
    const key = digest(identifier), attempts = (await db.prepare("SELECT count,expires_at FROM admin_attempts WHERE key=?").get(key));
    if (attempts && Number(attempts.expires_at) > now && Number(attempts.count) >= 8) throw new AccountError("Muitas tentativas. Aguarde 15 minutos.", 429);
    (await db.prepare("INSERT INTO admin_attempts VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN admin_attempts.expires_at>? THEN admin_attempts.count+1 ELSE 1 END,expires_at=CASE WHEN admin_attempts.expires_at>? THEN admin_attempts.expires_at ELSE ? END").run(key, now + 900000, now, now, now + 900000));
  }
  const row = (await db.prepare("SELECT id,email,password_hash FROM admin_accounts WHERE email=?").get(normalized));
  const stored = row ? String(row.password_hash) : `${"0".repeat(32)}:${"0".repeat(128)}`;
  const [salt, hash] = stored.split(":");
  const candidate = await derive(typeof password === "string" ? password.slice(0, 128) : "", salt, 64) as Buffer;
  if (!row || typeof password !== "string" || password.length > 128 || !timingSafeEqual(candidate, Buffer.from(hash, "hex"))) throw new AccountError("E-mail ou senha inválidos.", 401);
  const token = randomBytes(32).toString("hex");
  (await db.prepare("DELETE FROM admin_sessions WHERE expires_at<?").run(now));
  (await db.prepare("INSERT INTO admin_sessions VALUES(?,?,?)").run(digest(token), String(row.id), now + 8 * 3600000));
  return { token, admin: { id: String(row.id), email: String(row.email) } };
}
export async function revokeAdmin(token?: string) {
  if (token) (await (await catalogDatabase()).prepare("DELETE FROM admin_sessions WHERE token_hash=?").run(digest(token)));
}
export function setAdminCookie(response: NextResponse, request: NextRequest, token: string, maxAge = 8 * 3600) {
  response.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:" || process.env.GEEK_SWIM_SECURE_COOKIE === "true", path: "/", maxAge });
}
export async function changeAdminPassword(id: string, current: unknown, next: unknown) {
  if (typeof next !== "string" || next.length < 12 || next.length > 128) throw new AccountError("Use uma senha entre 12 e 128 caracteres.");
  if(current===next)throw new AccountError("Escolha uma senha diferente da atual.");
  const db = (await catalogDatabase()), row = (await db.prepare("SELECT password_hash FROM admin_accounts WHERE id=?").get(id));
  if (!row) throw new AccountError("Acesso inválido.", 401);
  const [oldSalt, oldHash] = String(row.password_hash).split(":");
  const candidate = await derive(typeof current === "string" ? current.slice(0, 128) : "", oldSalt, 64) as Buffer;
  if (typeof current !== "string" || current.length > 128 || !timingSafeEqual(candidate, Buffer.from(oldHash, "hex"))) throw new AccountError("A senha atual não confere.", 400);
  const salt = randomBytes(16).toString("hex"), key = await derive(next, salt, 64) as Buffer;
  (await db.exec("BEGIN IMMEDIATE"));
  try {
    const result=(await db.prepare("UPDATE admin_accounts SET password_hash=? WHERE id=? AND password_hash=?").run(`${salt}:${key.toString("hex")}`, id,String(row.password_hash)));if(!result.changes)throw new AccountError("A senha foi alterada em outra sessão. Entre novamente.",409);
    (await db.prepare("DELETE FROM admin_sessions WHERE admin_id=?").run(id));
    (await db.prepare("INSERT INTO admin_audit(admin_id,action,created_at) VALUES(?,'password-change',?)").run(id, Date.now()));
    (await db.exec("COMMIT"));
  } catch (error) { (await db.exec("ROLLBACK")); throw error; }
}
