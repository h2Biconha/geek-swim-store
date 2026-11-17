"use client";
import { stripeCheckoutUrl } from "@/lib/stripe-checkout";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { STRIPE_CHECKOUT, RESERVATION_ONLY } from "@/lib/commerce-mode";
import { formatMoney } from "@/lib/cart-totals";
import PixPayment from "./PixPayment";
function StripePayment({ reservationId }: { reservationId: string }) {
  const { refresh } = useAuth();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [state, setState] = useState(""),
    [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let finished = false;
    async function load() {
      try {
        const response = await fetch(
            "/api/payments/status?reservationId=" +
              encodeURIComponent(reservationId),
            { cache: "no-store", signal: controller.signal },
          ),
          data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Não foi possível conferir o pedido.");
        if (controller.signal.aborted) return;
        finished = [
          "paid",
          "preparing",
          "shipped",
          "completed",
          "cancelled",
          "expired",
        ].includes(data.state);
        setState(data.state);
        setTotal(data.totalCents ?? null);
        setError("");
        if (["paid", "preparing", "shipped", "completed"].includes(data.state))
          await refresh();
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Falha ao conferir pagamento.",
          );
      }
    }
    void load();
    const timer = setInterval(() => {
      if (!finished && document.visibilityState === "visible") void load();
    }, 10000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [reservationId, refresh]);
  async function pay() {
    setBusy(true);
    setError("");
    try {
      window.location.assign(await stripeCheckoutUrl(reservationId));
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Falha ao abrir pagamento.",
      );
      setBusy(false);
    }
  }
  const paid = ["paid", "preparing", "shipped", "completed"].includes(state),
    closed = ["cancelled", "expired"].includes(state);
  return (
    <section className="pix-payment">
      <span className="eyebrow">PEDIDO / {reservationId}</span>
      <h2>{paid ? "Pagamento confirmado." : "Seu pedido, com segurança."}</h2>
      {paid ? (
        <p role="status">
          Pagamento recebido. Acompanhe a preparação na sua conta.
        </p>
      ) : closed ? (
        <p>
          Este pedido foi encerrado. Se já pagou, fale com o atendimento antes
          de tentar novamente.
        </p>
      ) : total === null ? (
        <p>
          A equipe está conferindo disponibilidade e frete. O pagamento será
          liberado aqui após a aprovação do total.
        </p>
      ) : (
        <>
          <p>
            Total aprovado: <strong>{formatMoney(total)}</strong>, incluindo o
            frete.
          </p>
          <p>
            Você será direcionado à Stripe para pagar com cartão. A confirmação
            chega automaticamente à sua conta.
          </p>
          <button
            className="button button-ink"
            disabled={busy}
            onClick={() => void pay()}
          >
            {busy ? "Abrindo pagamento…" : "Pagar com segurança ↗"}
          </button>
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Link className="text-link" href="/conta">
        Acompanhar meu pedido ↗
      </Link>
    </section>
  );
}
export default function OrderPayment({
  reservationId,
}: {
  reservationId: string;
}) {
  if (RESERVATION_ONLY) return null;
  return STRIPE_CHECKOUT ? (
    <StripePayment reservationId={reservationId} />
  ) : (
    <PixPayment reservationId={reservationId} />
  );
}
