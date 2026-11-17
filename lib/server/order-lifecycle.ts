import "server-only";
import { cloudDatabase, type StoreDatabase } from "./store-database";
import { resolve } from "node:path";
import { catalogDatabase } from "./catalog-db";
import { AccountError } from "./errors";
import type { LocalReservation } from "@/context/AuthContext";
import { normalizeTrackingCode } from "@/lib/order-tracking";
import { queueOrderEmail } from "./order-notifications";
export const orderStatuses = [
  "request_prepared",
  "paid",
  "preparing",
  "shipped",
  "completed",
  "cancelled",
  "expired",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];
export async function inventoryAlias(db: StoreDatabase) {
  await catalogDatabase();
  await db.exec(
    "CREATE TABLE IF NOT EXISTS order_stock(reservation_id TEXT NOT NULL,product_id TEXT NOT NULL,quantity INTEGER NOT NULL,released INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(reservation_id,product_id));CREATE TABLE IF NOT EXISTS checkout_requests(customer_id TEXT NOT NULL,request_key TEXT NOT NULL,reservation_id TEXT NOT NULL,PRIMARY KEY(customer_id,request_key));CREATE TABLE IF NOT EXISTS order_audit(id INTEGER PRIMARY KEY,order_id TEXT NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,created_at INTEGER NOT NULL)",
  );
  if (cloudDatabase()) return "inventory";
  const filename = resolve(
      /* turbopackIgnore: true */ process.env.GEEK_SWIM_CATALOG_DATABASE_PATH ||
        ".store/catalog.sqlite",
    ),
    attached = await db.prepare("PRAGMA database_list").all();
  if (
    attached.some(
      (row) => resolve(String(row.file)) === filename && row.name === "main",
    )
  )
    return "main";
  if (!attached.some((row) => row.name === "inventory"))
    await db.prepare("ATTACH DATABASE ? AS inventory").run(filename);
  return "inventory";
}
export async function allocateStock(
  db: StoreDatabase,
  alias: string,
  order: LocalReservation,
  preservePrices = false,
) {
  const quantities = new Map<string, number>();
  for (const item of order.items)
    quantities.set(
      item.productId,
      (quantities.get(item.productId) || 0) + item.quantity,
    );
  for (const [id, quantity] of quantities) {
    const row = await db
      .prepare(
        `SELECT payload,status FROM ${alias}.catalog_products WHERE id=?`,
      )
      .get(id);
    if (!row || row.status !== "published")
      throw new AccountError("Uma das peças não está mais disponível.", 409);
    const product = JSON.parse(String(row.payload));
    for (const item of order.items.filter((item) => item.productId === id)) {
      if (!product.sizes.includes(item.size))
        throw new AccountError("Opção indisponível.");
      if (!preservePrices) {
        item.unitPriceCents = product.priceCents ?? null;
        item.name = product.name;
      }
    }
    if (product.stock == null) continue;
    if (product.stock < quantity)
      throw new AccountError("Estoque insuficiente. Atualize a sacola.", 409);
    product.stock -= quantity;
    await db
      .prepare(
        `UPDATE ${alias}.catalog_products SET payload=?,version=version+1,updated_at=? WHERE id=?`,
      )
      .run(JSON.stringify(product), Date.now(), id);
    await db
      .prepare(
        "INSERT INTO order_stock VALUES(?,?,?,0) ON CONFLICT(reservation_id,product_id) DO UPDATE SET released=0,quantity=excluded.quantity",
      )
      .run(order.id, id, quantity);
  }
}
async function releaseStock(db: StoreDatabase, alias: string, id: string) {
  for (const hold of await db
    .prepare(
      "SELECT product_id,quantity FROM order_stock WHERE reservation_id=? AND released=0",
    )
    .all(id)) {
    const row = await db
      .prepare(`SELECT payload FROM ${alias}.catalog_products WHERE id=?`)
      .get(String(hold.product_id));
    if (row) {
      const product = JSON.parse(String(row.payload));
      if (product.stock != null) {
        product.stock += Number(hold.quantity);
        await db
          .prepare(
            `UPDATE ${alias}.catalog_products SET payload=?,version=version+1,updated_at=? WHERE id=?`,
          )
          .run(JSON.stringify(product), Date.now(), String(hold.product_id));
      }
    }
  }
  await db
    .prepare("UPDATE order_stock SET released=1 WHERE reservation_id=?")
    .run(id);
}
export async function transitionOrder(
  db: StoreDatabase,
  id: string,
  status: OrderStatus,
  actor: string,
  customerId?: string,
  trackingCode?: unknown,
) {
  const code =
    status === "shipped" ? normalizeTrackingCode(trackingCode) : null;
  if (status === "shipped" && !code)
    throw new AccountError(
      "Informe o código de rastreio dos Correios (duas letras, nove números e duas letras).",
    );
  const releasing = status === "cancelled" || status === "expired";
  const payments = await import("./stripe-payments");
  let closedReference: string | null = null;
  if (releasing) {
    // Authorize before touching a remote payment, including on invalid transitions.
    const source = await db
      .prepare("SELECT customer_id,payload FROM reservations WHERE id=?")
      .get(id);
    if (!source || (customerId && source.customer_id !== customerId))
      throw new AccountError("Pedido não encontrado.", 404);
    if (JSON.parse(String(source.payload)).status !== "request_prepared")
      throw new AccountError(
        "Esta mudança de estado não está disponível.",
        409,
      );
    if (customerId && status !== "cancelled")
      throw new AccountError("Operação não permitida.", 403);
    closedReference = await payments.closeStripeBeforeRelease(id);
  }
  const alias = await inventoryAlias(db);
  await db.exec("BEGIN IMMEDIATE");
  try {
    const row = await db
      .prepare("SELECT customer_id,payload FROM reservations WHERE id=?")
      .get(id);
    if (!row || (customerId && row.customer_id !== customerId))
      throw new AccountError("Pedido não encontrado.", 404);
    const order = JSON.parse(String(row.payload)) as LocalReservation;
    const allowed: Record<OrderStatus, OrderStatus[]> = {
      request_prepared: ["paid", "cancelled", "expired"],
      paid: ["preparing"],
      preparing: ["shipped"],
      shipped: ["completed"],
      completed: [],
      cancelled: ["paid"],
      expired: ["paid"],
    };
    if (customerId && status !== "cancelled")
      throw new AccountError("Operação não permitida.", 403);
    if (!allowed[order.status]?.includes(status))
      throw new AccountError(
        "Esta mudança de estado não está disponível.",
        409,
      );
    if (status === "paid") {
      if (order.status === "expired" || order.status === "cancelled")
        await allocateStock(db, alias, order, true);
      const quote = await db
        .prepare("SELECT payload FROM pix_quotes WHERE reservation_id=?")
        .get(id);
      if (!quote)
        throw new AccountError(
          "Defina o total antes de confirmar o pagamento.",
        );
    }
    if (status === "cancelled" || status === "expired") {
      if ((await payments.stripePaymentReference(id)) !== closedReference)
        throw new AccountError(
          "Pagamento atualizado durante o cancelamento. Tente novamente.",
          409,
        );
      await releaseStock(db, alias, id);
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (status === "shipped")
      order.tracking = {
        carrier: "Correios",
        code: code!,
        shippedAt: order.updatedAt,
      };
    if (status === "paid") order.paidAt = order.updatedAt;
    await db
      .prepare("UPDATE reservations SET payload=? WHERE id=?")
      .run(JSON.stringify(order), id);
    await db
      .prepare(
        "INSERT INTO order_audit(order_id,actor,action,created_at) VALUES(?,?,?,?)",
      )
      .run(id, actor, status, Date.now());
    await queueOrderEmail(db, order);
    await db.exec("COMMIT");
    return order;
  } catch (error) {
    await db.exec("ROLLBACK");
    throw error;
  }
}
export async function expireOrders(
  db: StoreDatabase,
  transition: typeof transitionOrder = transitionOrder,
) {
  await inventoryAlias(db);
  for (const row of await db
    .prepare(
      "SELECT id,payload FROM reservations WHERE json_extract(payload,'$.status')='request_prepared' AND json_extract(payload,'$.expiresAt')<? ORDER BY created_at LIMIT 200",
    )
    .all(new Date().toISOString())) {
    const order = JSON.parse(String(row.payload)) as LocalReservation;
    if (
      order.status === "request_prepared" &&
      order.expiresAt &&
      Date.parse(order.expiresAt) < Date.now()
    )
      try {
        await transition(db, String(row.id), "expired", "system:expiry");
      } catch (error) {
        if (error instanceof AccountError && error.status === 409) continue;
        // Expiry runs on account/catalog/checkout requests. A provider outage
        // must not make those unrelated requests fail or release unpaid holds
        // without first closing the remote payment. Leave the order intact and
        // retry on the next pass; stop this batch to avoid repeated slow calls.
        console.error("Order expiration deferred", {
          orderId: String(row.id),
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        break;
      }
  }
}
