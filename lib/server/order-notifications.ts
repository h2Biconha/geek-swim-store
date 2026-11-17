import "server-only";
import type { StoreDatabase } from "./store-database";
import type { LocalReservation } from "@/context/AuthContext";
import { CORREIOS_TRACKING_URL } from "@/lib/order-tracking";

export function orderEmailEnabled() {
  return Boolean(
    process.env.RESEND_API_KEY &&
    process.env.GEEK_SWIM_EMAIL_FROM &&
    process.env.GEEK_SWIM_OPERATIONS_TOKEN &&
    process.env.GEEK_SWIM_SITE_ORIGIN?.startsWith("https://"),
  );
}
export async function queueOrderEmail(
  db: StoreDatabase,
  order: LocalReservation,
) {
  if (!["paid", "preparing", "shipped", "completed"].includes(order.status))
    return;
  await db.exec(
    "CREATE TABLE IF NOT EXISTS automation_outbox(id TEXT PRIMARY KEY,event_type TEXT NOT NULL,payload TEXT NOT NULL,created_at BIGINT NOT NULL,delivered_at BIGINT,attempts BIGINT NOT NULL DEFAULT 0)",
  );
  await db
    .prepare(
      "INSERT OR IGNORE INTO automation_outbox(id,event_type,payload,created_at,attempts) VALUES(?,?,?,?,0)",
    )
    .run(
      `email-order-${order.id}-${order.status}`,
      "email.order_update",
      JSON.stringify({
        reservationId: order.id,
        status: order.status,
        tracking: order.tracking,
      }),
      Date.now(),
    );
}
export async function orderEmail(
  db: StoreDatabase,
  payload: {
    reservationId: string;
    status: string;
    tracking?: LocalReservation["tracking"];
  },
) {
  const row = await db
    .prepare(
      "SELECT c.email,r.payload FROM reservations r JOIN customers c ON c.id=r.customer_id WHERE r.id=?",
    )
    .get(payload.reservationId);
  if (!row) throw Error("Pedido indisponível para notificação.");
  const order = JSON.parse(String(row.payload)) as LocalReservation;
  const messages: Record<string, [string, string]> = {
    paid: [
      "Pagamento confirmado",
      "Recebemos a confirmação do seu pagamento. Agora vamos preparar seu pedido.",
    ],
    preparing: [
      "Pedido em preparação",
      "Seu pedido entrou em preparação com nosso parceiro de produção.",
    ],
    shipped: [
      "Pedido enviado",
      "Seu pedido foi enviado. Acompanhe as atualizações dos Correios pelo código abaixo.",
    ],
    completed: [
      "Pedido concluído",
      "Seu pedido foi concluído. Se precisar de ajuda com a entrega ou a peça, fale com nosso atendimento.",
    ],
  };
  const message = messages[payload.status];
  if (!message) throw Error("Notificação inválida.");
  const link = new URL("/conta?aba=orders", process.env.GEEK_SWIM_SITE_ORIGIN)
    .href;
  const items = order.items
    .map((item) => `${item.quantity} × ${item.name} · ${item.size}`)
    .join("\n");
  const tracking =
    payload.status === "shipped" && payload.tracking
      ? `\n\nCorreios: ${payload.tracking.code}\n${CORREIOS_TRACKING_URL}`
      : "";
  return {
    from: process.env.GEEK_SWIM_EMAIL_FROM,
    to: [String(row.email)],
    subject: `${message[0]} · ${order.id} — GEEK SWIM`,
    text: `${message[1]}\n\nPedido ${order.id}\n${items}${tracking}\n\nConsulte valores, endereço e andamento na sua conta:\n${link}\n\nAtendimento: ${new URL("/atendimento", process.env.GEEK_SWIM_SITE_ORIGIN).href}`,
  };
}
