import "server-only";
import { createHmac, createHash } from "node:crypto";
import { stripeDatabase } from "./stripe-payments";
import { claimJob, releaseJob, jobsDatabase } from "./operational-jobs";
import { AccountError } from "./errors";
import {
  recoveryEnabled,
  recoveryDatabase,
  openRecovery,
} from "./password-recovery";
import { orderEmailEnabled, orderEmail } from "./order-notifications";

export function outboxEnabled() {
  return Boolean(process.env.N8N_WEBHOOK_URL && process.env.N8N_WEBHOOK_TOKEN);
}
export async function outboxStatus() {
  const db = await stripeDatabase();
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS pending FROM automation_outbox WHERE delivered_at IS NULL",
    )
    .get();
  const failed = await db
    .prepare(
      "SELECT id,event_type,attempts,created_at FROM automation_outbox WHERE delivered_at IS NULL AND attempts>=8 ORDER BY created_at LIMIT 20",
    )
    .all();
  return {
    enabled: outboxEnabled(),
    emailEnabled: orderEmailEnabled(),
    pending: Number(row?.pending || 0),
    failed,
  };
}
export async function deliverOutbox(send: typeof fetch = fetch) {
  if (!outboxEnabled() && !recoveryEnabled() && !orderEmailEnabled())
    throw new AccountError("Destino de notificações não configurado.", 503);
  const target = outboxEnabled() ? new URL(process.env.N8N_WEBHOOK_URL!) : null;
  if (
    target &&
    (target.protocol !== "https:" || target.username || target.password)
  )
    throw new AccountError("Destino de notificações inválido.", 503);
  const db = await stripeDatabase();
  let delivered = 0,
    failed = 0,
    skipped = 0;
  await jobsDatabase();
  const rows = await db
    .prepare(
      "SELECT o.id,o.event_type,o.payload,o.created_at,o.attempts FROM automation_outbox o LEFT JOIN operational_jobs j ON j.id=('outbox:' || o.id) WHERE o.delivered_at IS NULL AND o.attempts<8 AND (j.expires_at IS NULL OR j.expires_at<=?) AND ((o.event_type='email.password_reset' AND ?=1) OR (o.event_type='order.paid' AND ?=1) OR (o.event_type='email.order_update' AND ?=1)) ORDER BY o.attempts,o.created_at LIMIT 2",
    )
    .all(
      Date.now(),
      recoveryEnabled() ? 1 : 0,
      outboxEnabled() ? 1 : 0,
      orderEmailEnabled() ? 1 : 0,
    );
  for (const row of rows) {
    const id = String(row.id),
      job = "outbox:" + id,
      owner = await claimJob(job, 120000);
    if (!owner) {
      skipped++;
      continue;
    }
    try {
      // Re-read after the claim: a different worker may already have delivered it.
      const fresh = await db
        .prepare(
          "SELECT delivered_at,attempts FROM automation_outbox WHERE id=?",
        )
        .get(id);
      if (!fresh || fresh.delivered_at != null || Number(fresh.attempts) >= 8) {
        await releaseJob(job, owner);
        skipped++;
        continue;
      }
      await db
        .prepare("UPDATE automation_outbox SET attempts=attempts+1 WHERE id=?")
        .run(id);
      if (row.event_type === "email.password_reset") {
        const payload = openRecovery(JSON.parse(String(row.payload)).sealed);
        const tokenHash = createHash("sha256")
          .update(payload.token)
          .digest("hex");
        const reset = await (
          await recoveryDatabase()
        )
          .prepare(
            "SELECT token_hash FROM password_resets WHERE token_hash=? AND email=? AND expires_at>?",
          )
          .get(tokenHash, payload.email, Date.now());
        if (reset) {
          const link = new URL(
            "/recuperar-senha",
            process.env.GEEK_SWIM_SITE_ORIGIN,
          );
          link.hash = "token=" + payload.token;
          const response = await send("https://api.resend.com/emails", {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(8000),
            headers: {
              Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
              "Content-Type": "application/json",
              "Idempotency-Key": id,
            },
            body: JSON.stringify({
              from: process.env.GEEK_SWIM_EMAIL_FROM,
              to: [payload.email],
              subject: "Recupere sua senha — GEEK SWIM",
              text: `Para escolher uma nova senha, acesse:\n${link.href}\n\nO link é válido por 30 minutos e pode ser usado uma vez. Se você não pediu esta alteração, ignore esta mensagem.`,
            }),
          });
          if (!response.ok) throw Error("Email delivery failed");
        }
      } else if (row.event_type === "email.order_update") {
        const body = await orderEmail(db, JSON.parse(String(row.payload)));
        const response = await send("https://api.resend.com/emails", {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
            "Idempotency-Key": id,
          },
          body: JSON.stringify(body),
        });
        if (!response.ok) throw Error("Email delivery failed");
      } else {
        const body = JSON.stringify({
          id,
          type: row.event_type,
          createdAt: new Date(Number(row.created_at)).toISOString(),
          data: JSON.parse(String(row.payload)),
        });
        const timestamp = String(Date.now());
        const signature = createHmac("sha256", process.env.N8N_WEBHOOK_TOKEN!)
          .update(timestamp + "." + body)
          .digest("hex");
        const response = await send(target!, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.N8N_WEBHOOK_TOKEN}`,
            "Idempotency-Key": id,
            "X-GeekSwim-Timestamp": timestamp,
            "X-GeekSwim-Signature": signature,
          },
          body,
        });
        if (!response.ok) throw Error("Delivery failed");
      }
      await db
        .prepare("UPDATE automation_outbox SET delivered_at=? WHERE id=?")
        .run(Date.now(), id);
      await releaseJob(job, owner);
      delivered++;
    } catch {
      const next =
        Date.now() + Math.min(3600000, 30000 * 2 ** Number(row.attempts));
      await (
        await jobsDatabase()
      )
        .prepare(
          "UPDATE operational_jobs SET expires_at=? WHERE id=? AND owner=?",
        )
        .run(next, job, owner);
      console.error("Outbox delivery failed", {
        eventId: id,
        attempt: Number(row.attempts) + 1,
      });
      failed++;
    }
  }
  return { delivered, failed, skipped };
}
export async function retryOutbox(id: unknown) {
  if (typeof id !== "string" || id.length > 200)
    throw new AccountError("Evento inválido.");
  const db = await stripeDatabase(),
    job = "outbox:" + id,
    owner = await claimJob(job, 120000);
  if (!owner)
    throw new AccountError(
      "Evento em processamento ou aguardando nova tentativa.",
      409,
    );
  try {
    await db
      .prepare(
        "UPDATE automation_outbox SET attempts=0 WHERE id=? AND delivered_at IS NULL",
      )
      .run(id);
  } finally {
    await releaseJob(job, owner);
  }
}
