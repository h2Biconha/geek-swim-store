import "server-only";
import { queueOrderEmail } from "./order-notifications";
import Stripe from "stripe";
import { accountDatabase, customerOrder } from "./accounts";
import { customerQuote } from "./pix-quotes";
import { AccountError } from "./errors";
import { inventoryAlias, allocateStock } from "./order-lifecycle";
import type { LocalReservation } from "@/context/AuthContext";

export function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key)
    throw new AccountError(
      "Pagamentos indisponíveis. Consulte o atendimento.",
      503,
    );
  return new Stripe(key, { maxNetworkRetries: 2, timeout: 15000 });
}
export function stripeEnabled() {
  return (
    process.env.NEXT_PUBLIC_CHECKOUT_MODE === "stripe" &&
    process.env.STRIPE_PAYMENTS_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET)
  );
}
export async function stripeDatabase() {
  const db = await accountDatabase();
  await db.exec(
    "CREATE TABLE IF NOT EXISTS stripe_sessions(reservation_id TEXT PRIMARY KEY,customer_id TEXT NOT NULL,session_id TEXT UNIQUE NOT NULL,total_cents BIGINT NOT NULL,currency TEXT NOT NULL,created_at BIGINT NOT NULL);CREATE TABLE IF NOT EXISTS stripe_events(event_id TEXT PRIMARY KEY,session_id TEXT NOT NULL,processed_at BIGINT NOT NULL);CREATE TABLE IF NOT EXISTS automation_outbox(id TEXT PRIMARY KEY,event_type TEXT NOT NULL,payload TEXT NOT NULL,created_at BIGINT NOT NULL,delivered_at BIGINT,attempts BIGINT NOT NULL DEFAULT 0)",
  );
  await db.exec(
    "CREATE TABLE IF NOT EXISTS stripe_checkout_intents(reservation_id TEXT PRIMARY KEY,customer_id TEXT NOT NULL,payload TEXT NOT NULL,total_cents BIGINT NOT NULL,created_at BIGINT NOT NULL)",
  );
  return db;
}
export function validateStripePayment(
  session: Stripe.Checkout.Session,
  expected: {
    reservationId: string;
    customerId: string;
    sessionId: string;
    totalCents: number;
  },
) {
  if (
    session.id !== expected.sessionId ||
    session.client_reference_id !== expected.reservationId ||
    session.metadata?.reservationId !== expected.reservationId ||
    session.metadata?.customerId !== expected.customerId ||
    session.mode !== "payment" ||
    session.currency !== "brl" ||
    session.amount_total !== expected.totalCents ||
    session.livemode !== (process.env.STRIPE_MODE === "live")
  )
    throw new AccountError(
      "Pagamento divergente. Conferência necessária.",
      409,
    );
  return session.payment_status === "paid";
}
export async function createStripeCheckout(
  reservationId: string,
  customerId: string,
  client?: Stripe,
) {
  if (!stripeEnabled())
    throw new AccountError(
      "Pagamentos online ainda não estão disponíveis.",
      503,
    );
  if (!/^GS-[A-F0-9]{8}$/.test(reservationId))
    throw new AccountError("Pedido inválido.");
  const stripe = client ?? stripeClient(),
    db = await stripeDatabase();
  await inventoryAlias(db);
  await db.exec("BEGIN IMMEDIATE");
  try {
    const order = await customerOrder(reservationId, customerId),
      quote = await customerQuote(reservationId, customerId);
    if (
      order.status !== "request_prepared" ||
      !order.expiresAt ||
      Date.parse(order.expiresAt) <= Date.now()
    )
      throw new AccountError("Reserva expirada. Solicite um novo pedido.", 410);
    if (!order.deliveryAddress)
      throw new AccountError(
        "Confirme o endereço de entrega no checkout.",
        409,
      );
    const previous = await db
      .prepare("SELECT * FROM stripe_sessions WHERE reservation_id=?")
      .get(reservationId);
    let intent = await db
      .prepare(
        "SELECT payload,total_cents FROM stripe_checkout_intents WHERE reservation_id=?",
      )
      .get(reservationId);
    if (!previous && !intent) {
      const origin = new URL(process.env.GEEK_SWIM_SITE_ORIGIN || "");
      if (
        origin.protocol !== "https:" &&
        !(
          process.env.NODE_ENV !== "production" &&
          ["localhost", "127.0.0.1"].includes(origin.hostname)
        )
      )
        throw new AccountError("Configuração de pagamento inválida.", 503);
      const expiresAt = Math.floor(Date.parse(order.createdAt) / 1000) + 3600;
      if (expiresAt < Math.floor(Date.now() / 1000) + 1800)
        throw new AccountError(
          "Reserva expirada. Solicite um novo pedido.",
          410,
        );
      const subtotal = order.items.reduce(
        (sum, item) => sum + (item.unitPriceCents ?? NaN) * item.quantity,
        0,
      );
      if (
        !Number.isSafeInteger(subtotal) ||
        subtotal !== quote.subtotalCents ||
        quote.totalCents !== subtotal + quote.shippingCents ||
        quote.totalCents <= 0
      )
        throw new AccountError("Confira o total com o atendimento.", 409);
      const params: Stripe.Checkout.SessionCreateParams = {
        mode: "payment",
        locale: "pt-BR",
        allowed_payment_method_types: ["card"],
        client_reference_id: reservationId,
        metadata: { reservationId, customerId },
        payment_intent_data: { metadata: { reservationId, customerId } },
        line_items: [
          {
            price_data: {
              currency: "brl",
              unit_amount: quote.totalCents,
              product_data: {
                name: "GEEK SWIM · Pedido " + reservationId,
                description:
                  "Produtos e frete conforme total aprovado na loja.",
              },
            },
            quantity: 1,
          },
        ],
        success_url: origin.origin + "/conta?aba=orders",
        cancel_url:
          origin.origin +
          "/pagamento?reserva=" +
          encodeURIComponent(reservationId),
        expires_at: expiresAt,
      };
      await db
        .prepare("INSERT INTO stripe_checkout_intents VALUES(?,?,?,?,?)")
        .run(
          reservationId,
          customerId,
          JSON.stringify(params),
          quote.totalCents,
          Date.now(),
        );
      intent = {
        payload: JSON.stringify(params),
        total_cents: quote.totalCents,
      };
    }
    await db.exec("COMMIT");
    // Persist the exact idempotent request before calling Stripe. A crash can be
    // recovered by either checkout or cancellation, without holding an inventory lock.
    const session = previous
      ? await stripe.checkout.sessions.retrieve(String(previous.session_id))
      : await stripe.checkout.sessions.create(
          JSON.parse(String(intent!.payload)),
          { idempotencyKey: "geekswim-checkout-" + reservationId },
        );
    validateStripePayment(session, {
      reservationId,
      customerId,
      sessionId: session.id,
      totalCents: Number(previous?.total_cents ?? intent!.total_cents),
    });
    if (session.status !== "open" || !session.url)
      throw new AccountError(
        "Este pagamento já foi encerrado. Acompanhe sua conta antes de tentar novamente.",
        409,
      );
    const target = new URL(session.url);
    if (
      target.protocol !== "https:" ||
      target.hostname !== "checkout.stripe.com"
    )
      throw new AccountError("Destino de pagamento inválido.", 503);
    await db.exec("BEGIN IMMEDIATE");
    const current = await customerOrder(reservationId, customerId);
    if (
      current.status !== "request_prepared" ||
      !current.expiresAt ||
      Date.parse(current.expiresAt) <= Date.now()
    )
      throw new AccountError("Reserva encerrada. Consulte sua conta.", 410);
    await db
      .prepare("INSERT OR IGNORE INTO stripe_sessions VALUES(?,?,?,?,?,?)")
      .run(
        reservationId,
        customerId,
        session.id,
        Number(previous?.total_cents ?? intent!.total_cents),
        "brl",
        Date.now(),
      );
    const saved = await db
      .prepare("SELECT session_id FROM stripe_sessions WHERE reservation_id=?")
      .get(reservationId);
    if (saved?.session_id !== session.id)
      throw new AccountError("Sessão divergente. Consulte o atendimento.", 409);
    current.expiresAt = new Date(session.expires_at * 1000).toISOString();
    await db
      .prepare("UPDATE reservations SET payload=? WHERE id=?")
      .run(JSON.stringify(current), reservationId);
    await db.exec("COMMIT");
    return { url: session.url };
  } catch (error) {
    await db.exec("ROLLBACK").catch(() => {});
    throw error;
  }
}
// Called only with a session retrieved from Stripe's authenticated API.
export async function recordStripePayment(
  session: Stripe.Checkout.Session,
  eventId: string,
) {
  const db = await stripeDatabase();
  const alias = await inventoryAlias(db);
  await db.exec("BEGIN IMMEDIATE");
  try {
    if (
      await db
        .prepare("SELECT event_id FROM stripe_events WHERE event_id=?")
        .get(eventId)
    ) {
      await db.exec("COMMIT");
      return;
    }
    const row = await db
      .prepare("SELECT * FROM stripe_sessions WHERE session_id=?")
      .get(session.id);
    if (!row)
      throw new AccountError("Sessão de pagamento ainda não registrada.", 409);
    const paid = validateStripePayment(session, {
      reservationId: String(row.reservation_id),
      customerId: String(row.customer_id),
      sessionId: String(row.session_id),
      totalCents: Number(row.total_cents),
    });
    if (!paid) {
      await db.exec("COMMIT");
      return;
    }
    const source = await db
      .prepare("SELECT payload FROM reservations WHERE id=? AND customer_id=?")
      .get(String(row.reservation_id), String(row.customer_id));
    if (!source) throw new AccountError("Pedido não encontrado.", 404);
    const order = JSON.parse(String(source.payload)) as LocalReservation;
    if (!["paid", "preparing", "shipped", "completed"].includes(order.status)) {
      if (["expired", "cancelled"].includes(order.status))
        await allocateStock(db, alias, order, true);
      order.status = "paid";
      order.paidAt = new Date().toISOString();
      order.updatedAt = order.paidAt;
      await db
        .prepare("UPDATE reservations SET payload=? WHERE id=?")
        .run(JSON.stringify(order), order.id);
      await db
        .prepare(
          "INSERT INTO order_audit(order_id,actor,action,created_at) VALUES(?,?,?,?)",
        )
        .run(
          order.id,
          eventId.startsWith("reconcile-paid-")
            ? "stripe:reconciliation"
            : "stripe:webhook",
          "paid",
          Date.now(),
        );
      await db
        .prepare(
          "INSERT OR IGNORE INTO automation_outbox(id,event_type,payload,created_at,attempts) VALUES(?,?,?,?,0)",
        )
        .run(
          "stripe-paid-" + session.id,
          "order.paid",
          JSON.stringify({ reservationId: order.id }),
          Date.now(),
        );
    }
    await queueOrderEmail(db, order);
    await db
      .prepare("INSERT INTO stripe_events VALUES(?,?,?)")
      .run(eventId, session.id, Date.now());
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK");
    throw error;
  }
}
export async function handleStripeEvent(event: Stripe.Event) {
  if (
    ![
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
    ].includes(event.type)
  )
    return;
  const eventSession = event.data.object as Stripe.Checkout.Session;
  const session = await stripeClient().checkout.sessions.retrieve(
    eventSession.id,
  );
  await recordStripePayment(session, event.id);
}
export async function reconcileStripePayment(
  reservationId: string,
  customerId: string,
  client?: Stripe,
) {
  const order = await customerOrder(reservationId, customerId);
  if (
    !stripeEnabled() ||
    ["paid", "preparing", "shipped", "completed"].includes(order.status)
  )
    return { order, checked: false };
  const db = await stripeDatabase();
  const row = await db
    .prepare(
      "SELECT * FROM stripe_sessions WHERE reservation_id=? AND customer_id=?",
    )
    .get(reservationId, customerId);
  if (!row) return { order, checked: false };
  // Ownership and the stored session are resolved before any network call. No inventory transaction is held.
  const session = await (client ?? stripeClient()).checkout.sessions.retrieve(
    String(row.session_id),
  );
  const paid = validateStripePayment(session, {
    reservationId,
    customerId,
    sessionId: String(row.session_id),
    totalCents: Number(row.total_cents),
  });
  if (paid) await recordStripePayment(session, "reconcile-paid-" + session.id);
  return {
    order: paid ? await customerOrder(reservationId, customerId) : order,
    checked: true,
    paymentStatus: session.payment_status,
  };
}
export async function stripePaymentReference(reservationId: string) {
  const db = await stripeDatabase();
  const row = await db
    .prepare("SELECT session_id FROM stripe_sessions WHERE reservation_id=?")
    .get(reservationId);
  if (row) return "session:" + String(row.session_id);
  const intent = await db
    .prepare(
      "SELECT payload FROM stripe_checkout_intents WHERE reservation_id=?",
    )
    .get(reservationId);
  return intent ? "intent:" + String(intent.payload) : null;
}
// Network work precedes the stock transaction; the caller rechecks the reference
// under the inventory lock, aborting if a concurrent checkout appeared.
export async function closeStripeBeforeRelease(
  reservationId: string,
  client?: Stripe,
) {
  const reference = await stripePaymentReference(reservationId);
  if (reference === null) return null;
  const stripe = client ?? stripeClient();
  const session = reference.startsWith("session:")
    ? await stripe.checkout.sessions.retrieve(reference.slice(8))
    : await stripe.checkout.sessions.create(JSON.parse(reference.slice(7)), {
        idempotencyKey: "geekswim-checkout-" + reservationId,
      });
  if (session.status === "expired") return reference;
  if (session.status !== "open")
    throw new AccountError(
      "Pagamento em confirmação. Aguarde antes de encerrar o pedido.",
      409,
    );
  await stripe.checkout.sessions.expire(session.id);
  return reference;
}
