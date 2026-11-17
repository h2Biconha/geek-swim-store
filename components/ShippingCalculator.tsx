"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { maskCEP } from "@/lib/customer";
import { formatMoney } from "@/lib/cart-totals";
import { track } from "@/lib/analytics";
import type { ShippingItem, ShippingQuote } from "@/lib/shipping";
import { shippingBasketKey } from "@/lib/shipping";

export default function ShippingCalculator({
  source = "product",
  productId,
  deliveryPostalCode,
}: {
  source?: string;
  productId?: string;
  deliveryPostalCode?: string;
}) {
  const { profile } = useAuth(),
    {
      items,
      postalCode,
      setPostalCode,
      shippingSelection,
      setShippingSelection,
    } = useCart();
  const groupId = useId();
  const [cep, setCEP] = useState(postalCode || profile?.address.cep || "");
  const [result, setResult] = useState<{
      signature: string;
      quote: ShippingQuote;
    } | null>(null),
    [error, setError] = useState<{ signature: string; message: string } | null>(
      null,
    ),
    [pending, setPending] = useState<string | null>(null);
  const version = useRef(0),
    destination = deliveryPostalCode === undefined ? cep : deliveryPostalCode;
  const selection: ShippingItem[] = productId
    ? [{ productId, quantity: 1 }]
    : items.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));
  const signature = shippingBasketKey(selection, destination);
  const quote =
      result?.signature === signature
        ? result.quote
        : source !== "product" && shippingSelection?.basketKey === signature
          ? shippingSelection.quote
          : null,
    busy = pending === signature;
  const selectedCode =
    shippingSelection?.basketKey === signature
      ? shippingSelection.serviceCode
      : "";
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(
      () => setResult((current) => (current === result ? null : current)),
      Math.max(0, Date.parse(result.quote.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [result]);
  async function calculate() {
    const current = ++version.current;
    setPending(signature);
    setError(null);
    setResult(null);
    if (source !== "product") setShippingSelection(null);
    try {
      const response = await fetch("/api/shipping/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postalCode: destination, items: selection }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Consulta indisponível.");
      if (current !== version.current) return;
      setResult({ signature, quote: data.quote });
      setPostalCode(maskCEP(destination));
      track("calculate_shipping", { source, status: "success" });
    } catch (error) {
      if (current === version.current)
        setError({
          signature,
          message:
            error instanceof Error ? error.message : "Consulta indisponível.",
        });
    } finally {
      if (current === version.current) setPending(null);
    }
  }
  return (
    <div className="shipping-calculator">
      {deliveryPostalCode === undefined ? (
        <label>
          CEP de entrega
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={9}
            value={cep}
            onChange={(event) => {
              const value = maskCEP(event.target.value);
              setCEP(value);
              setPostalCode(value);
              setResult(null);
              setError(null);
              version.current++;
              setPending(null);
            }}
            placeholder="00000-000"
          />
        </label>
      ) : (
        <p>Consultar frete para {maskCEP(destination)}</p>
      )}
      <button
        type="button"
        className="button button-outline"
        disabled={
          busy ||
          destination.replace(/\D/g, "").length !== 8 ||
          !selection.length
        }
        onClick={() => void calculate()}
        data-track="shipping:calculate"
      >
        {busy ? "Consultando…" : "Calcular frete"}
      </button>
      {error?.signature === signature && <p role="alert">{error.message}</p>}
      {quote && (
        <div className="shipping-result">
          <strong>
            {quote.provider === "fixed"
              ? `Frete fixo para ${quote.state}`
              : `Frete para ${maskCEP(quote.postalCode)}`}
          </strong>
          {quote.services.map((service) =>
            source !== "product" && quote.provider === "fixed" ? (
              <label key={service.code} className="shipping-option">
                <input
                  type="radio"
                  name={groupId}
                  checked={selectedCode === service.code}
                  onChange={() =>
                    setShippingSelection({
                      quote,
                      serviceCode: service.code,
                      basketKey: signature,
                    })
                  }
                />
                <span>
                  {service.name}
                  <br />
                  <small>
                    Transporte de referência: {service.transitDays} dias úteis
                  </small>
                </span>
                <strong>{formatMoney(service.priceCents)}</strong>
              </label>
            ) : (
              <div key={service.code}>
                <span>
                  {service.name}
                  <br />
                  <small>
                    Transporte de referência: {service.transitDays} dias úteis
                  </small>
                </span>
                <strong>{formatMoney(service.priceCents)}</strong>
              </div>
            ),
          )}
          <p>
            {quote.provider === "fixed"
              ? "O frete escolhido fica salvo no pedido. Os prazos exibidos são referências e podem variar conforme a localidade."
              : "Cotação consultada nos Correios."}
          </p>
          {source === "product" && (
            <p>
              Referência para uma unidade. Escolha a entrega na sacola ou no
              checkout.
            </p>
          )}
          {selectedCode && source !== "product" && (
            <p role="status">
              Entrega escolhida: {selectedCode}. Valor incluído no resumo.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
