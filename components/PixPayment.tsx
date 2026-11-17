"use client";
import "@/app/pix.css";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { orderLabels } from "@/lib/order-status";

type Payment = {
  payload: string;
  qrCode: string;
  receiver: string;
  city: string;
  key: string;
  quote?: {
    subtotalCents: number;
    shippingCents: number;
    totalCents: number;
    expiresAt?: string;
    reservationId: string;
  };
};
export default function PixPayment({
  reservationId,
}: {
  reservationId?: string;
}) {
  const { refresh } = useAuth();
  const titleId = useId();
  const [payment, setPayment] = useState<Payment | null>(null),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false),
    [attempt, setAttempt] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [outcome, setOutcome] = useState<{
    state: "paid" | "preparing" | "shipped" | "completed";
    paidAt?: string;
  } | null>(null);
  const code = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined,
      expiryTimer: ReturnType<typeof setTimeout> | undefined,
      busy = false,
      ready = false,
      checks = 0;
    async function load() {
      if (
        busy ||
        ready ||
        controller.signal.aborted ||
        document.visibilityState === "hidden"
      )
        return;
      busy = true;
      clearTimeout(timer);
      try {
        const response = await fetch(
          "/api/payments/pix" +
            (reservationId
              ? "?reservationId=" + encodeURIComponent(reservationId)
              : ""),
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 409) {
          setWaiting(true);
          setError(data.error);
          if (++checks < 60) timer = setTimeout(() => void load(), 5000);
          return;
        }
        if (!response.ok) {
          if (response.status === 410) setPayment(null);
          throw new Error(data.error || "Pix indisponível.");
        }
        if (data.state) {
          ready = true;
          setPayment(null);
          setOutcome(data);
          setError("");
          await refresh();
          return;
        }
        setWaiting(false);
        setError("");
        setPayment(data);
        clearTimeout(expiryTimer);
        if (data.quote?.expiresAt) {
          const delay = Date.parse(data.quote.expiresAt) - Date.now() + 100;
          if (Number.isFinite(delay) && delay > 0)
            expiryTimer = setTimeout(
              () => void load(),
              Math.min(delay, 2147483647),
            );
        }
        if (reservationId && ++checks < 90)
          timer = setTimeout(() => void load(), 10000);
      } catch (error) {
        if (!controller.signal.aborted) {
          setWaiting(false);
          setError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar o Pix.",
          );
        }
      } finally {
        busy = false;
      }
    }
    const resume = () => void load();
    void load();
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      clearTimeout(expiryTimer);
      controller.abort();
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [attempt, reservationId, refresh]);
  async function copy() {
    if (!payment) return;
    try {
      await navigator.clipboard.writeText(payment.payload);
      setCopied(true);
    } catch {
      code.current?.focus();
      code.current?.select();
      setError(
        "Selecione e copie o código abaixo para colar no aplicativo do seu banco.",
      );
    }
  }
  if (outcome)
    return (
      <section className="pix-payment" aria-labelledby={titleId}>
        <span className="eyebrow">PEDIDO / {reservationId}</span>
        <h2 id={titleId}>{orderLabels[outcome.state]}</h2>
        <p role="status">
          Recebimento confirmado pela equipe. Não faça outro pagamento.
        </p>
        {outcome.paidAt && (
          <p>{new Date(outcome.paidAt).toLocaleString("pt-BR")}</p>
        )}
        <Link href="/conta" className="button button-ink">
          Acompanhar meu pedido ↗
        </Link>
      </section>
    );
  return (
    <section className="pix-payment" aria-labelledby={titleId}>
      <div>
        <span className="eyebrow">PAGAMENTO DIRETO / PIX</span>
        <h2 id={titleId}>Seu Pix, sem complicar.</h2>
        <p>
          {reservationId
            ? "Pague sua reserva aqui com QR Code ou Pix Copia e Cola."
            : "Confirme o valor total com o atendimento antes de pagar."}
        </p>
      </div>
      {error && (
        <p
          role={waiting ? "status" : "alert"}
          className={waiting ? "store-note" : "form-error"}
        >
          {error}
        </p>
      )}
      {!payment ? (
        <div aria-live="polite">
          {waiting && (
            <p>
              Verificamos a liberação do QR automaticamente por alguns minutos.
            </p>
          )}
          {error ? (
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setError("");
                setAttempt((value) => value + 1);
              }}
            >
              Carregar Pix novamente
            </button>
          ) : (
            "Preparando seu QR Code…"
          )}
        </div>
      ) : (
        <>
          {payment.quote && (
            <div className="pix-total-banner" role="status">
              <span>Total a pagar</span>
              <strong>
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(payment.quote.totalCents / 100)}
              </strong>
              <small>
                Frete:{" "}
                {payment.quote.shippingCents === 0
                  ? "grátis"
                  : new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }).format(payment.quote.shippingCents / 100)}
              </small>
              {payment.quote.expiresAt && (
                <small>
                  Estoque reservado até{" "}
                  {new Date(payment.quote.expiresAt).toLocaleTimeString(
                    "pt-BR",
                    { hour: "2-digit", minute: "2-digit" },
                  )}
                  .
                </small>
              )}
            </div>
          )}
          <div className="pix-payment-grid">
            <div className="pix-qr">
              <Image
                src={payment.qrCode}
                width={400}
                height={400}
                alt={
                  payment.quote
                    ? "QR Code Pix com o total da reserva e frete"
                    : "QR Code Pix sem valor fixo"
                }
                unoptimized
              />
              <a
                href={payment.qrCode}
                download="geekswim-pix.png"
                className="text-link"
              >
                Baixar QR Code ↓
              </a>
            </div>
            <div className="pix-receiver">
              <span className="pix-status">
                Conferência manual do pagamento
              </span>
              <dl>
                <dt>Recebedor informado</dt>
                <dd>{payment.receiver}</dd>
                <dt>Chave celular</dt>
                <dd>{payment.key}</dd>
                <dt>Cidade</dt>
                <dd>{payment.city}</dd>
                <dt>Valor</dt>
                <dd>
                  {payment.quote
                    ? new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      }).format(payment.quote.totalCents / 100)
                    : "Informe o total combinado no seu banco."}
                </dd>
                {payment.quote && (
                  <>
                    <dt>Composição do total</dt>
                    <dd>
                      Produtos: {(payment.quote.subtotalCents / 100).toFixed(2)}{" "}
                      · Frete: {(payment.quote.shippingCents / 100).toFixed(2)}
                    </dd>
                    <dt>Reserva</dt>
                    <dd>{payment.quote.reservationId}</dd>
                  </>
                )}
              </dl>
              <p>
                Abra o Pix no aplicativo do seu banco, escaneie o QR Code ou use
                o Copia e Cola. Confira o titular e se a conta de destino é a
                Santander combinada antes de confirmar.
              </p>
            </div>
          </div>
          <label className="pix-code">
            Pix Copia e Cola
            <textarea
              ref={code}
              readOnly
              value={payment.payload}
              rows={3}
              spellCheck={false}
            />
          </label>
          <button
            type="button"
            className="button button-ink"
            onClick={() => void copy()}
          >
            {copied ? "Código copiado ✓" : "Copiar código Pix"}
          </button>
          <span role="status" className="pix-copy-status">
            {copied
              ? "Cole no Pix Copia e Cola do aplicativo do seu banco."
              : ""}
          </span>
          <p className="pix-payment-note">
            O QR estático não expira no banco. A reserva de estoque dura 30
            minutos; após esse prazo, confirme com a equipe antes de pagar. Este
            QR Code não confirma o pagamento automaticamente. Após pagar,
            informe sua referência de reserva ao atendimento. A confirmação
            depende da conferência do recebimento na conta; não repita o
            pagamento se já enviou o valor.
          </p>
        </>
      )}
    </section>
  );
}
