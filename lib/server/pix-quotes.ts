import "server-only";
import { accountDatabase, customerOrder } from "./accounts";
import { readCatalog } from "./catalog";
import { AccountError } from "./errors";
import type { LocalReservation } from "@/context/AuthContext";
export type PixQuote = {
  reservationId: string;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  expiresAt?: string;
  createdAt: number;
};
async function db() {
  const database = await accountDatabase();
  await database.exec(
    "CREATE TABLE IF NOT EXISTS pix_quotes(reservation_id TEXT PRIMARY KEY REFERENCES reservations(id),customer_id TEXT NOT NULL,payload TEXT NOT NULL,admin_id TEXT NOT NULL,created_at INTEGER NOT NULL)",
  );
  return database;
}
export async function customerQuote(
  reservationId: string,
  customerId: string,
): Promise<PixQuote> {
  const orderRow = await (
    await db()
  )
    .prepare("SELECT payload FROM reservations WHERE id=? AND customer_id=?")
    .get(reservationId, customerId);
  if (!orderRow) throw new AccountError("Pedido não encontrado.", 404);
  const order = JSON.parse(String(orderRow.payload));
  if (
    [
      "cancelled",
      "expired",
      "paid",
      "preparing",
      "shipped",
      "completed",
    ].includes(order.status)
  )
    throw new AccountError(
      ["cancelled", "expired"].includes(order.status)
        ? "Este pedido foi cancelado ou expirou. Se já pagou, fale com o atendimento antes de tentar novamente."
        : "Pagamento já confirmado. Não pague novamente; acompanhe seu pedido na conta.",
      410,
    );
  const row = await (
    await db()
  )
    .prepare(
      "SELECT payload FROM pix_quotes WHERE reservation_id=? AND customer_id=?",
    )
    .get(reservationId, customerId);
  if (!row)
    throw new AccountError(
      "O pagamento aguarda a confirmação dos preços, disponibilidade e frete pelo atendimento.",
      409,
    );
  return JSON.parse(String(row.payload));
}
export async function autoReleaseFreeShipping(
  reservation: LocalReservation,
  customerId: string,
) {
  if (process.env.GEEK_SWIM_FREE_SHIPPING !== "true") return;
  const row = await (
    await db()
  )
    .prepare("SELECT customer_id FROM reservations WHERE id=?")
    .get(reservation.id);
  if (!row || row.customer_id !== customerId)
    throw new AccountError("Reserva não encontrada.", 404);
  if (
    reservation.items.some((item) => item.unitPriceCents == null) ||
    !reservation.items.some((item) => (item.unitPriceCents || 0) > 0)
  )
    return;
  return await releasePixQuote(reservation.id, 0, "checkout:free-shipping");
}
export async function autoReleaseCheckoutPayment(
  reservationId: string,
  customerId: string,
) {
  // Re-read the canonical order. Browser totals and shipping are never trusted here.
  const reservation = await customerOrder(reservationId, customerId);
  if (reservation.status !== "request_prepared") return;
  const existing = await (
    await db()
  )
    .prepare(
      "SELECT payload FROM pix_quotes WHERE reservation_id=? AND customer_id=?",
    )
    .get(reservationId, customerId);
  if (existing) return JSON.parse(String(existing.payload)) as PixQuote;
  if (
    !reservation.deliveryAddress ||
    reservation.items.some((item) => item.unitPriceCents == null) ||
    !reservation.items.some((item) => (item.unitPriceCents || 0) > 0)
  )
    return;
  const shipping =
    reservation.shipping?.priceCents ??
    (process.env.GEEK_SWIM_FREE_SHIPPING === "true" ? 0 : undefined);
  if (shipping === undefined) return;
  try {
    return await releasePixQuote(reservationId, shipping, "checkout:automatic");
  } catch (error) {
    // A concurrent retry may already have released this exact order. Never overwrite it.
    if (error instanceof AccountError && error.status === 409) {
      const saved = await (
        await db()
      )
        .prepare(
          "SELECT payload FROM pix_quotes WHERE reservation_id=? AND customer_id=?",
        )
        .get(reservationId, customerId);
      if (saved) return JSON.parse(String(saved.payload)) as PixQuote;
    }
    throw error;
  }
}
export async function listPixReservations() {
  return (
    await (
      await db()
    )
      .prepare(
        "SELECT r.id,r.payload,c.profile,q.payload AS quote FROM reservations r JOIN customers c ON c.id=r.customer_id LEFT JOIN pix_quotes q ON q.reservation_id=r.id ORDER BY r.created_at DESC LIMIT 100",
      )
      .all()
  ).map((row) => ({
    customerName: String(JSON.parse(String(row.profile)).name || "Cliente"),
    reservation: JSON.parse(String(row.payload)) as LocalReservation,
    quote: row.quote ? (JSON.parse(String(row.quote)) as PixQuote) : null,
  }));
}
export async function releasePixQuote(
  id: unknown,
  shipping: unknown,
  adminId: string,
): Promise<PixQuote> {
  if (
    typeof id !== "string" ||
    !/^GS-[A-F0-9]{8}$/.test(id) ||
    typeof shipping !== "number" ||
    !Number.isSafeInteger(shipping) ||
    shipping < 0 ||
    shipping > 1000000
  )
    throw new AccountError("Informe referência e frete válidos.");
  const database = await db();
  await database.exec("BEGIN IMMEDIATE");
  try {
    if (
      await database
        .prepare("SELECT reservation_id FROM pix_quotes WHERE reservation_id=?")
        .get(id)
    )
      throw new AccountError(
        "O Pix já foi liberado. O valor foi preservado para evitar cobranças divergentes.",
        409,
      );
    const row = await database
      .prepare("SELECT customer_id,payload FROM reservations WHERE id=?")
      .get(id);
    if (!row) throw new AccountError("Reserva não encontrada.", 404);
    const reservation = JSON.parse(String(row.payload)) as LocalReservation;
    if (reservation.shipping && shipping !== reservation.shipping.priceCents)
      throw new AccountError(
        "Preserve o frete fixo escolhido pelo cliente. Para outra entrega, prepare um novo pedido.",
        409,
      );
    if (
      reservation.status !== "request_prepared" ||
      !reservation.expiresAt ||
      Date.parse(reservation.expiresAt) <= Date.now()
    )
      throw new AccountError(
        "Esta reserva não está mais disponível para pagamento.",
        409,
      );
    const catalog = await readCatalog();
    let subtotalCents = 0;
    for (const item of reservation.items) {
      const product = catalog.find((product) => product.id === item.productId);
      // Honor the saved price; older 'sob consulta' reservations need a price published first.
      const price = item.unitPriceCents ?? product?.priceCents;
      if (!Number.isSafeInteger(price) || price == null || price < 0)
        throw new AccountError(
          `Defina o preço de ${item.name} antes de liberar o Pix.`,
        );
      subtotalCents += price * item.quantity;
    }
    const totalCents = subtotalCents + shipping;
    if (
      !Number.isSafeInteger(totalCents) ||
      totalCents <= 0 ||
      totalCents > 100000000
    )
      throw new AccountError("Total da reserva inválido.");
    const quote = {
      reservationId: id,
      subtotalCents,
      shippingCents: shipping,
      totalCents,
      expiresAt: reservation.expiresAt,
      createdAt: Date.now(),
    };
    await database
      .prepare("INSERT INTO pix_quotes VALUES(?,?,?,?,?)")
      .run(
        id,
        String(row.customer_id),
        JSON.stringify(quote),
        adminId,
        quote.createdAt,
      );
    await database.exec("COMMIT");
    return quote;
  } catch (error) {
    await database.exec("ROLLBACK");
    throw error;
  }
}
