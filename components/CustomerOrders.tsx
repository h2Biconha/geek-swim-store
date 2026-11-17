"use client";
import { RESERVATION_ONLY, STRIPE_CHECKOUT } from "@/lib/commerce-mode";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { orderLabels } from "@/lib/order-status";
import { formatMoney } from "@/lib/cart-totals";
import { CORREIOS_TRACKING_URL } from "@/lib/order-tracking";
export default function CustomerOrders() {
  const { reservations, tickets, refresh } = useAuth(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState<string | null>(null);
  const hasActiveOrders = reservations.some((order) =>
    ["request_prepared", "paid", "preparing", "shipped"].includes(order.status),
  );
  const latestReservations = useRef(reservations);
  useEffect(() => {
    latestReservations.current = reservations;
  }, [reservations]);
  useEffect(() => {
    if (!hasActiveOrders) return;
    let pending = false,
      active = true;
    async function sync() {
      if (document.visibilityState !== "visible" || pending) return;
      pending = true;
      try {
        if (STRIPE_CHECKOUT) {
          for (const order of latestReservations.current.filter(
            (order) => order.status === "request_prepared",
          )) {
            const r = await fetch(
              "/api/payments/status?reservationId=" +
                encodeURIComponent(order.id),
              { cache: "no-store" },
            );
            if (!r.ok) throw new Error("Falha ao consultar Stripe.");
          }
        }
        await refresh();
      } catch {
        if (active)
          setError(
            "Não foi possível atualizar automaticamente. Use Atualizar pedidos.",
          );
      } finally {
        pending = false;
      }
    }
    void sync();
    const timer = setInterval(() => void sync(), 10000);
    const onVisible = () => {
      void sync();
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hasActiveOrders, refresh]);
  async function refreshPayments() {
    const pending = reservations.filter(
      (order) => order.status === "request_prepared",
    );
    if (STRIPE_CHECKOUT) {
      for (const order of pending) {
        const response = await fetch(
          "/api/payments/status?reservationId=" + encodeURIComponent(order.id),
          { cache: "no-store" },
        );
        if (!response.ok)
          throw new Error("Não foi possível consultar o pagamento agora.");
      }
    }
    await refresh();
  }
  async function update() {
    setBusy(true);
    setError("");
    try {
      await refreshPayments();
    } catch {
      setError("Não foi possível atualizar os pedidos.");
    } finally {
      setBusy(false);
    }
  }
  async function cancel(id: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
          `/api/reservations/${encodeURIComponent(id)}/cancel`,
          { method: "POST" },
        ),
        data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setConfirm(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao cancelar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="reservation-history">
      <p className="store-note">
        Acompanhe o estado do seu pedido. Esta tela atualiza automaticamente
        enquanto houver pedidos em andamento. Pagamentos online são confirmados
        automaticamente pelo provedor; pagamentos manuais dependem de
        conferência.
      </p>
      <button
        className="button button-outline"
        disabled={busy}
        onClick={() => void update()}
      >
        {busy ? "Atualizando…" : "Atualizar pedidos"}
      </button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {reservations.length ? (
        reservations.map((order) => (
          <article key={order.id}>
            <span className="micro">
              {order.id} /{" "}
              {new Date(order.createdAt).toLocaleDateString("pt-BR")}
            </span>
            <h3>{orderLabels[order.status]}</h3>
            {order.paidAt && (
              <p>
                Recebimento confirmado em{" "}
                {new Date(order.paidAt).toLocaleString("pt-BR")}.
              </p>
            )}
            <ul>
              {order.items.map((item, index) => (
                <li key={index}>
                  {item.quantity} × {item.name} · {item.size}
                </li>
              ))}
            </ul>
            {order.shipping && (
              <p>
                Frete fixo {order.shipping.name}:{" "}
                {formatMoney(order.shipping.priceCents)} ·{" "}
                {order.shipping.state}
              </p>
            )}
            {order.deliveryAddress && (
              <p>
                Entrega: {order.deliveryAddress.street},{" "}
                {order.deliveryAddress.number} · {order.deliveryAddress.city}/
                {order.deliveryAddress.state}
              </p>
            )}
            {order.tracking && (
              <div aria-label="Rastreamento da entrega">
                <p>Correios · Código de rastreio: <strong>{order.tracking.code}</strong></p>
                <p>Enviado em {new Date(order.tracking.shippedAt).toLocaleDateString("pt-BR")}.</p>
                <a className="text-link" href={CORREIOS_TRACKING_URL} target="_blank" rel="noopener noreferrer">Acompanhar nos Correios ↗</a>
                <p>Use o código acima no site dos Correios. As primeiras atualizações podem aparecer após o processamento da postagem.</p>
              </div>
            )}
            {order.status === "request_prepared" && (
              <>
                {!RESERVATION_ONLY && (
                  <Link
                    className="text-link"
                    href={`${STRIPE_CHECKOUT ? "/pagamento" : "/pix"}?reserva=${encodeURIComponent(order.id)}`}
                  >
                    Continuar pagamento ↗
                  </Link>
                )}
                {order.expiresAt && (
                  <p>
                    Reserva de estoque até{" "}
                    {new Date(order.expiresAt).toLocaleString("pt-BR")}. Não
                    pague após esse horário sem falar com a equipe.
                  </p>
                )}
                {confirm === order.id ? (
                  <div>
                    <p>
                      Se já pagou, fale com o atendimento antes de cancelar.
                      Esta ação não devolve dinheiro.
                    </p>
                    <button
                      className="button button-outline"
                      disabled={busy}
                      onClick={() => void cancel(order.id)}
                    >
                      Confirmar cancelamento
                    </button>
                    <button
                      className="text-link"
                      onClick={() => setConfirm(null)}
                    >
                      Voltar
                    </button>
                  </div>
                ) : (
                  <button
                    className="text-link"
                    onClick={() => setConfirm(order.id)}
                  >
                    Cancelar pedido pendente
                  </button>
                )}
              </>
            )}
            {order.status === "expired" && (
              <p>
                Não faça um novo pagamento. Caso já tenha pago, entre em contato
                com o atendimento.
              </p>
            )}
          </article>
        ))
      ) : (
        <div className="catalog-empty">
          <h3>Você ainda não tem pedidos.</h3>
          <Link href="/colecoes/solar-mode" className="text-link">
            Explorar a coleção ↗
          </Link>
        </div>
      )}
      <h3>Solicitações à equipe</h3>
      {tickets.length ? (
        tickets.map((ticket) => (
          <article key={ticket.id}>
            <h3>{ticket.topic}</h3>
            <p>{ticket.message}</p>
          </article>
        ))
      ) : (
        <p>Nenhuma solicitação preparada.</p>
      )}
    </div>
  );
}
