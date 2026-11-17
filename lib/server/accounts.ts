import "server-only";
import { inventoryAlias, allocateStock, expireOrders } from "./order-lifecycle";
import { openStoreDatabase, type StoreDatabase } from "./store-database";
import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import type { CustomerProfile, LocalReservation } from "@/context/AuthContext";
import {
  digits,
  maskCPF,
  maskCEP,
  validateCPF,
  type Address,
} from "@/lib/customer";
import { readCatalog } from "./catalog";
import type { OrderShipping } from "@/lib/shipping";

const derive = promisify(scrypt);
let database: StoreDatabase | undefined;
import { AccountError } from "./errors";
export { AccountError } from "./errors";
async function db() {
  if (database) return database;
  database = await openStoreDatabase("accounts");
  await database.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,cpf TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,profile TEXT NOT NULL,created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY,customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,payload TEXT NOT NULL,created_at INTEGER NOT NULL);`);
  return database;
}
export async function accountDatabase() {
  return await db();
}
function text(value: unknown, max = 150) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function address(value: unknown): Address {
  if (!value || typeof value !== "object")
    throw new AccountError("Preencha o endereço completo.");
  const item = value as Record<string, unknown>;
  const result = {
    cep: maskCEP(text(item.cep)),
    street: text(item.street),
    neighborhood: text(item.neighborhood),
    city: text(item.city),
    state: text(item.state, 2).toUpperCase(),
    number: text(item.number, 20),
    complement: text(item.complement),
  };
  if (
    digits(result.cep).length !== 8 ||
    !result.street ||
    !result.neighborhood ||
    !result.city ||
    !/^[A-Z]{2}$/.test(result.state) ||
    !result.number
  )
    throw new AccountError("Confira os campos obrigatórios do endereço.");
  return result;
}
export function validateProfile(value: unknown): Omit<CustomerProfile, "id"> {
  if (!value || typeof value !== "object")
    throw new AccountError("Dados de cadastro inválidos.");
  const data = value as Record<string, unknown>;
  const name = text(data.name, 100),
    email = text(data.email).toLowerCase(),
    whatsapp = text(data.whatsapp, 25),
    cpf = maskCPF(text(data.cpf));
  if (name.split(/\s+/).length < 2)
    throw new AccountError("Informe nome e sobrenome.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new AccountError("Confira seu e-mail.");
  if (digits(whatsapp).length < 10 || digits(whatsapp).length > 15)
    throw new AccountError("Confira seu WhatsApp com DDD.");
  if (!validateCPF(cpf))
    throw new AccountError("CPF inválido. Confira os dígitos.");
  return {
    name,
    email,
    whatsapp,
    cpf,
    address: address(data.address),
    ...(data.giftAddress ? { giftAddress: address(data.giftAddress) } : {}),
  };
}
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function rateLimit(key: string, limit = 10, windowMs = 900000) {
  const hash = digest(key),
    now = Date.now(),
    database = await db();
  await database.prepare("DELETE FROM attempts WHERE expires_at<?").run(now);
  const row = await database
    .prepare(
      "INSERT INTO attempts(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN attempts.expires_at>? THEN attempts.count+1 ELSE 1 END, expires_at=CASE WHEN attempts.expires_at>? THEN attempts.expires_at ELSE ? END RETURNING count",
    )
    .get(hash, now + windowMs, now, now, now + windowMs);
  if (Number(row?.count) > limit)
    throw new AccountError(
      "Muitas tentativas. Aguarde e tente novamente.",
      429,
    );
}
export async function registerAccount(value: unknown, password: unknown) {
  const profile = validateProfile(value);
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    throw new AccountError("Crie uma senha entre 12 e 128 caracteres.");
  const salt = randomBytes(16).toString("hex");
  const key = (await derive(password, salt, 64)) as Buffer;
  const stored = salt + ":" + key.toString("hex");
  const id = randomUUID();
  try {
    await (
      await db()
    )
      .prepare("INSERT INTO customers VALUES(?,?,?,?,?,?)")
      .run(
        id,
        profile.email,
        digits(profile.cpf),
        stored,
        JSON.stringify({ ...profile, id }),
        Date.now(),
      );
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE"))
      throw new AccountError(
        "Já existe um cadastro com estes dados. Entre com seu e-mail e senha.",
        409,
      );
    throw error;
  }
  return { ...profile, id };
}
export async function loginAccount(email: unknown, password: unknown) {
  const normalized = text(email).toLowerCase();
  await rateLimit("login:" + normalized, 8);
  const row = await (
    await db()
  )
    .prepare("SELECT profile,password_hash FROM customers WHERE email=?")
    .get(normalized);
  const stored =
    typeof row?.password_hash === "string" && row.password_hash.includes(":")
      ? row.password_hash
      : "00000000000000000000000000000000:" + Buffer.alloc(64).toString("hex");
  const [salt, hash] = stored.split(":");
  const candidate = (await derive(
    typeof password === "string" ? password.slice(0, 128) : "",
    salt,
    64,
  )) as Buffer;
  if (
    !row ||
    !String(row.password_hash).includes(":") ||
    typeof password !== "string" ||
    password.length > 128 ||
    !timingSafeEqual(candidate, Buffer.from(hash, "hex"))
  )
    throw new AccountError("E-mail ou senha incorretos.", 401);
  return JSON.parse(String(row.profile)) as CustomerProfile;
}
export async function createSession(customerId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = Date.now() + 30 * 86400000;
  await (
    await db()
  )
    .prepare("DELETE FROM sessions WHERE expires_at<?")
    .run(Date.now());
  await (
    await db()
  )
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(digest(token), customerId, expires);
  return token;
}
export async function sessionProfile(
  token: string | undefined,
): Promise<CustomerProfile | null> {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await (
    await db()
  )
    .prepare(
      "SELECT c.profile FROM sessions s JOIN customers c ON c.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>?",
    )
    .get(digest(token), Date.now());
  return row ? (JSON.parse(String(row.profile)) as CustomerProfile) : null;
}
export async function revokeSession(token: string | undefined) {
  if (token)
    await (
      await db()
    )
      .prepare("DELETE FROM sessions WHERE token_hash=?")
      .run(digest(token));
}
export async function changeCustomerPassword(
  id: string,
  current: unknown,
  next: unknown,
) {
  await rateLimit("password:" + id, 5);
  if (typeof next !== "string" || next.length < 12 || next.length > 128)
    throw new AccountError("Use uma senha entre 12 e 128 caracteres.");
  const row = await (
    await db()
  )
    .prepare("SELECT password_hash FROM customers WHERE id=?")
    .get(id);
  if (!row || !String(row.password_hash).includes(":"))
    throw new AccountError(
      "Esta conta usa acesso social. Gerencie a senha no provedor de acesso.",
    );
  const [salt, hash] = String(row.password_hash).split(":"),
    candidate = (await derive(
      typeof current === "string" ? current.slice(0, 128) : "",
      salt,
      64,
    )) as Buffer;
  if (
    typeof current !== "string" ||
    current.length > 128 ||
    !timingSafeEqual(candidate, Buffer.from(hash, "hex"))
  )
    throw new AccountError("A senha atual não confere.");
  if (current === next)
    throw new AccountError("Escolha uma senha diferente da atual.");
  const nextSalt = randomBytes(16).toString("hex"),
    key = (await derive(next, nextSalt, 64)) as Buffer;
  await (await db()).exec("BEGIN IMMEDIATE");
  try {
    const result = await (
      await db()
    )
      .prepare(
        "UPDATE customers SET password_hash=? WHERE id=? AND password_hash=?",
      )
      .run(nextSalt + ":" + key.toString("hex"), id, String(row.password_hash));
    if (!result.changes)
      throw new AccountError(
        "A senha foi alterada em outra sessão. Entre novamente.",
        409,
      );
    await (
      await db()
    )
      .prepare("DELETE FROM sessions WHERE customer_id=?")
      .run(id);
    await (await db()).exec("COMMIT");
  } catch (error) {
    await (await db()).exec("ROLLBACK");
    throw error;
  }
}
export async function updateProfile(id: string, value: unknown) {
  const previous = await (
    await db()
  )
    .prepare("SELECT profile FROM customers WHERE id=?")
    .get(id);
  const ownedProductIds = previous
    ? (JSON.parse(String(previous.profile)) as CustomerProfile)
        .ownedProductIds || []
    : [];
  const profile = { ...validateProfile(value), id, ownedProductIds };
  try {
    await (
      await db()
    )
      .prepare("UPDATE customers SET email=?,cpf=?,profile=? WHERE id=?")
      .run(profile.email, digits(profile.cpf), JSON.stringify(profile), id);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE"))
      throw new AccountError(
        "E-mail ou CPF já utilizado por outra conta.",
        409,
      );
    throw error;
  }
  return profile;
}
export async function updateCollection(
  id: string,
  input: unknown,
): Promise<CustomerProfile> {
  const products = await readCatalog(true);
  if (
    !input ||
    typeof input !== "object" ||
    !("productIds" in input) ||
    !Array.isArray(input.productIds) ||
    input.productIds.length > products.length
  )
    throw new AccountError("Selecione peças válidas para seu acervo.");
  const allowed = new Set(products.map((product) => product.id));
  if (
    input.productIds.some(
      (value: unknown) => typeof value !== "string" || !allowed.has(value),
    )
  )
    throw new AccountError("Esta peça não pertence ao catálogo.");
  const row = await (
    await db()
  )
    .prepare("SELECT profile FROM customers WHERE id=?")
    .get(id);
  if (!row)
    throw new AccountError("Entre na sua conta para organizar o acervo.", 401);
  const profile = {
    ...(JSON.parse(String(row.profile)) as CustomerProfile),
    ownedProductIds: [...new Set(input.productIds as string[])],
  };
  await (
    await db()
  )
    .prepare("UPDATE customers SET profile=? WHERE id=?")
    .run(JSON.stringify(profile), id);
  return profile;
}
export async function saveReservation(
  customerId: string,
  input: unknown,
  verifiedShipping?: OrderShipping,
): Promise<LocalReservation> {
  if (!input || typeof input !== "object")
    throw new AccountError("Reserva inválida.");
  const value = input as Record<string, unknown>;
  const requestKey =
    typeof value.requestKey === "string" ? value.requestKey : "";
  if (requestKey && !/^[a-f0-9-]{36}$/i.test(requestKey))
    throw new AccountError("Referência de requisição inválida.");
  const deliveryAddress =
    value.deliveryAddress === undefined
      ? undefined
      : address(value.deliveryAddress);
  if (
    !Array.isArray(value.items) ||
    !value.items.length ||
    value.items.length > 100
  )
    throw new AccountError("Selecione pelo menos uma peça.");
  const items = value.items.map((raw: unknown) => {
    if (!raw || typeof raw !== "object")
      throw new AccountError("Peça inválida.");
    const item = raw as Record<string, unknown>;
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
      throw new AccountError("Quantidade inválida.");
    return {
      productId: text(item.productId, 80),
      name: text(item.name, 150),
      size: text(item.size, 20),
      quantity,
      giftNote: "",
      unitPriceCents:
        typeof item.unitPriceCents === "number" ? item.unitPriceCents : null,
    };
  });
  const record: LocalReservation = {
    id: "GS-" + randomUUID().slice(0, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 60000).toISOString(),
    items,
    status: "request_prepared",
    intent: text(value.intent, 50),
    ...(deliveryAddress ? { deliveryAddress } : {}),
    ...(verifiedShipping ? { shipping: { ...verifiedShipping } } : {}),
  };
  const database = await db(),
    alias = await inventoryAlias(database);
  await database.exec("BEGIN IMMEDIATE");
  try {
    if (requestKey) {
      const previous = await database
        .prepare(
          "SELECT r.payload FROM checkout_requests k JOIN reservations r ON r.id=k.reservation_id WHERE k.customer_id=? AND k.request_key=?",
        )
        .get(customerId, requestKey);
      if (previous) {
        await database.exec("COMMIT");
        return JSON.parse(String(previous.payload));
      }
    }
    await allocateStock(database, alias, record);
    const sum = record.items.reduce(
      (sum, item) => sum + (item.unitPriceCents ?? 0) * item.quantity,
      0,
    );
    if (!Number.isSafeInteger(sum) || sum > 100000000)
      throw new AccountError("O valor da reserva excede o limite permitido.");
    await database
      .prepare("INSERT INTO reservations VALUES(?,?,?,?)")
      .run(record.id, customerId, JSON.stringify(record), Date.now());
    if (requestKey)
      await database
        .prepare("INSERT INTO checkout_requests VALUES(?,?,?)")
        .run(customerId, requestKey, record.id);
    await database.exec("COMMIT");
    return record;
  } catch (error) {
    await database.exec("ROLLBACK");
    throw error;
  }
}
export async function accountReservations(
  customerId: string,
): Promise<LocalReservation[]> {
  return (
    await (
      await db()
    )
      .prepare(
        "SELECT payload FROM reservations WHERE customer_id=? ORDER BY created_at DESC LIMIT 100",
      )
      .all(customerId)
  ).map((row) => JSON.parse(String(row.payload)) as LocalReservation);
}
export async function customerOrder(
  id: string,
  customerId: string,
): Promise<LocalReservation> {
  const row = await (
    await db()
  )
    .prepare("SELECT payload FROM reservations WHERE id=? AND customer_id=?")
    .get(id, customerId);
  if (!row) throw new AccountError("Pedido não encontrado.", 404);
  return JSON.parse(String(row.payload));
}

export async function cleanupExpiredOrders() {
  await expireOrders(await db());
}
export async function replayReservation(
  customerId: string,
  key: unknown,
): Promise<LocalReservation | null> {
  if (typeof key !== "string" || !/^[a-f0-9-]{36}$/i.test(key)) return null;
  await inventoryAlias(await db());
  const row = await (
    await db()
  )
    .prepare(
      "SELECT r.payload FROM checkout_requests k JOIN reservations r ON r.id=k.reservation_id WHERE k.customer_id=? AND k.request_key=?",
    )
    .get(customerId, key);
  return row ? JSON.parse(String(row.payload)) : null;
}
