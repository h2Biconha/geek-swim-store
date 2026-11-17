"use client";
import { STRIPE_CHECKOUT } from "@/lib/commerce-mode";
import { useState } from "react";
import type { LocalReservation } from "@/context/AuthContext";
import { orderLabels, orderNext } from "@/lib/order-status";
import {
  CORREIOS_TRACKING_URL,
  normalizeTrackingCode,
} from "@/lib/order-tracking";
export default function AdminOrderActions({
  order,
  onUpdate,
}: {
  order: LocalReservation;
  onUpdate: (order: LocalReservation) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [verify, setVerify] = useState(false),
    [trackingCode, setTrackingCode] = useState("");
  async function change(status: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
          `/api/admin/orders/${encodeURIComponent(order.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status,
              trackingCode,
              paymentVerified: status === "paid" && verify,
            }),
          },
        ),
        data = await response.json();
      if (!response.ok) throw new Error(data.error);
      onUpdate(data.order);
      setVerify(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na atualização.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="admin-order-actions">
      <p>
        <strong>{orderLabels[order.status]}</strong>
      </p>
      {order.status === "paid" && (
        <p>
          Pagamento confirmado. Compre as peças no painel da Hotprint usando o
          endereço deste pedido e o serviço{" "}
          {order.shipping?.name || "escolhido pelo cliente"}. Depois marque Em
          preparação. A compra no fornecedor é manual.
        </p>
      )}
      {order.status === "preparing" && (
        <div>
          <p>
            Após a Hotprint confirmar a postagem, confira e copie o código
            abaixo. Ele ficará visível para o cliente.
          </p>
          <label htmlFor={`tracking-${order.id}`}>
            Código de rastreio dos Correios
          </label>
          <input
            id={`tracking-${order.id}`}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={13}
            value={trackingCode}
            onChange={(event) =>
              setTrackingCode(event.target.value.toUpperCase())
            }
            placeholder="AA123456789BR"
          />
        </div>
      )}
      {order.tracking && (
        <p>
          Correios: <strong>{order.tracking.code}</strong> ·{" "}
          <a
            href={CORREIOS_TRACKING_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar rastreio ↗
          </a>
        </p>
      )}
      {orderNext[order.status]
        .filter((status) => !STRIPE_CHECKOUT || status !== "paid")
        .map((status) =>
          status === "paid" ? (
            <div key={status}>
              {!verify ? (
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={() => setVerify(true)}
                >
                  Confirmar recebimento do Pix
                </button>
              ) : (
                <>
                  <p>
                    Confira no extrato o valor total e o recebedor. Comprovante
                    sozinho não confirma crédito. Ao confirmar, o cliente verá o
                    pedido como pago.
                  </p>
                  <button
                    className="button button-ink"
                    disabled={busy}
                    onClick={() => void change("paid")}
                  >
                    Conferi no banco: marcar como pago
                  </button>
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => setVerify(false)}
                  >
                    Voltar
                  </button>
                </>
              )}
            </div>
          ) : (
            <button
              className="button button-outline"
              disabled={
                busy ||
                (status === "shipped" && !normalizeTrackingCode(trackingCode))
              }
              key={status}
              onClick={() => void change(status)}
            >
              {status === "cancelled"
                ? "Cancelar e liberar estoque"
                : status === "shipped"
                  ? "Confirmar postagem e enviar rastreio"
                  : status === "completed"
                    ? "Confirmar entrega e concluir"
                    : orderLabels[status]}
            </button>
          ),
        )}
      {error && (
        <p role="alert" className="admin-error">
          {error}
        </p>
      )}
    </div>
  );
}
