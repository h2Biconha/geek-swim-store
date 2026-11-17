"use client";
import { stripeCheckoutUrl } from "@/lib/stripe-checkout";
import { RESERVATION_ONLY, STRIPE_CHECKOUT } from "@/lib/commerce-mode";
import { productSelectionLabel } from "@/lib/product-selection";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth, type CustomerProfile } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import AddressFields, {
  validateAddress,
  type AddressErrors,
} from "./AddressFields";
import CartSummary from "./CartSummary";
import OrderPayment from "./OrderPayment";
import CatalogVisual from "./CatalogVisual";
import { formatMoney } from "@/lib/cart-totals";
import { useCheckoutPolicy } from "@/lib/use-checkout-policy";
import ShippingCalculator from "./ShippingCalculator";
import { shippingBasketKey } from "@/lib/shipping";

function CheckoutLogin() {
  const { login } = useAuth();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await login(String(form.get("email")), String(form.get("password")));
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Não foi possível entrar.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="checkout-section">
      <span className="eyebrow">01 / IDENTIFICAÇÃO</span>
      <h2>Seu pedido começa com você.</h2>
      <p>
        Entre para vincular a compra à sua conta. Sua sacola continua guardada.
      </p>
      <form className="checkout-login" onSubmit={submit}>
        <label>
          E-mail
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={150}
          />
        </label>
        <label>
          Senha
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="button button-ink" disabled={busy}>
          {busy ? "Entrando…" : "Entrar e continuar"}
        </button>
      </form>
      <p>
        Primeira compra?{" "}
        <Link href="/conta?continuar=checkout" className="text-link">
          Criar minha conta ↗
        </Link>
      </p>
    </section>
  );
}
function CheckoutOrder({ profile }: { profile: CustomerProfile }) {
  const { items, totalCents, unpricedCount, shippingSelection, setPostalCode } =
      useCart(),
    { addReservation, reservations } = useAuth();
  const { freeShipping, fixedShipping } = useCheckoutPolicy();
  const [delivery, setDelivery] = useState(profile.address),
    [intent, setIntent] = useState("Para Mim"),
    [errors, setErrors] = useState<AddressErrors>({}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [order, setOrder] = useState<{ id: string; signature: string } | null>(
      null,
    );
  const request = useRef<{ signature: string; key: string } | null>(null);
  const submitting = useRef(false),
    paymentArea = useRef<HTMLElement>(null);
  function updateDelivery(next: CustomerProfile["address"]) {
    setDelivery(next);
    setPostalCode(next.cep);
  }
  const basketKey = shippingBasketKey(
    items.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
    })),
    delivery.cep,
  );
  const shipping =
    !freeShipping &&
    shippingSelection?.basketKey === basketKey &&
    shippingSelection.quote.provider === "fixed"
      ? shippingSelection
      : null;
  const service = shipping?.quote.services.find(
    (service) => service.code === shipping.serviceCode,
  );
  const signature = JSON.stringify({
    shipping: service
      ? [service.code, service.priceCents, shipping?.quote.tableVersion]
      : null,
    items: items.map((item) => [
      item.key,
      item.product.id,
      item.size,
      item.quantity,
      item.product.priceCents,
    ]),
    delivery,
    intent,
  });
  const currentOrder = order?.signature === signature ? order : null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || currentOrder) return;
    const next = validateAddress(delivery);
    setErrors(next);
    if (Object.keys(next).length) {
      setError("Confira os campos do endereço.");
      return;
    }
    if (
      !items.length ||
      unpricedCount ||
      totalCents === null ||
      totalCents <= 0
    ) {
      setError(
        "Todos os produtos precisam ter preço definido antes de gerar o pagamento.",
      );
      return;
    }
    if (fixedShipping && !freeShipping && !service) {
      setError(
        "Calcule o frete e escolha a entrega antes de pagar. Acima de 3 itens, consulte o atendimento.",
      );
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      if (request.current?.signature !== signature) {
        const fingerprint = Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(signature),
            ),
          ),
        )
          .map((value) => value.toString(16).padStart(2, "0"))
          .join("");
        let key = crypto.randomUUID();
        try {
          const raw = localStorage.getItem("geek_swim_checkout_request");
          const prior = raw && raw.length < 20000 ? JSON.parse(raw) : null;
          if (
            !reservations.some(
              (order) =>
                order.id === prior?.orderId &&
                [
                  "cancelled",
                  "expired",
                  "paid",
                  "preparing",
                  "shipped",
                  "completed",
                ].includes(order.status),
            ) &&
            prior?.owner === profile.id &&
            prior?.fingerprint === fingerprint &&
            typeof prior.key === "string" &&
            /^[a-f0-9-]{36}$/i.test(prior.key)
          )
            key = prior.key;
          localStorage.setItem(
            "geek_swim_checkout_request",
            JSON.stringify({ owner: profile.id, fingerprint, key }),
          );
        } catch {}
        request.current = { signature, key };
      }
      const id = await addReservation({
        requestKey: request.current.key,
        intent,
        deliveryAddress: delivery,
        ...(service
          ? {
              shippingServiceCode: service.code,
              shippingPriceCents: service.priceCents,
              shippingTableVersion: shipping?.quote.tableVersion,
            }
          : {}),
        items: items.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          size: item.size,
          quantity: item.quantity,
        })),
      });
      try {
        const prior = JSON.parse(
          localStorage.getItem("geek_swim_checkout_request") || "null",
        );
        if (prior?.owner === profile.id && prior?.key === request.current.key)
          localStorage.setItem(
            "geek_swim_checkout_request",
            JSON.stringify({
              ...prior,
              orderId: id,
              cartItems: items.map((item) => ({
                key: item.key,
                productId: item.product.id,
                size: item.size,
                quantity: item.quantity,
              })),
            }),
          );
      } catch {}
      setOrder({ id, signature });
      if (STRIPE_CHECKOUT) {
        window.location.assign(await stripeCheckoutUrl(id));
      }
      requestAnimationFrame(() =>
        paymentArea.current?.scrollIntoView({
          behavior: "instant",
          block: "start",
        }),
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível preparar o pedido.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="checkout-main">
      <form onSubmit={submit}>
        <section className="checkout-section">
          <span className="eyebrow">01 / SEUS DADOS</span>
          <h2>Olá, {profile.name.split(" ")[0]}.</h2>
          <p>
            {profile.email}
            <br />
            {profile.whatsapp}
          </p>
          <Link className="text-link" href="/conta?aba=profile">
            Editar meus dados ↗
          </Link>
        </section>
        <section className="checkout-section">
          <span className="eyebrow">02 / ENTREGA</span>
          <h2>Onde seu universo chega?</h2>
          {profile.giftAddress && (
            <div className="checkout-address-options">
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => updateDelivery(profile.address)}
              >
                Usar endereço principal
              </button>
              <button
                type="button"
                className="button button-outline"
                disabled={busy}
                onClick={() => updateDelivery(profile.giftAddress!)}
              >
                Usar endereço para presente
              </button>
            </div>
          )}
          <fieldset disabled={busy} className="checkout-fields">
            <AddressFields
              title="Endereço de entrega"
              value={delivery}
              onChange={updateDelivery}
              errors={errors}
            />
            <label className="checkout-intent">
              Esta compra é
              <select
                value={intent}
                onChange={(event) => setIntent(event.target.value)}
              >
                <option>Para Mim</option>
                <option>Para Presente</option>
              </select>
            </label>
          </fieldset>
          <ShippingCalculator
            source="checkout"
            deliveryPostalCode={delivery.cep}
          />
          <p className="checkout-delivery-note">
            {freeShipping
              ? "Frete grátis neste pedido."
              : service
                ? `Frete ${service.name}: ${formatMoney(service.priceCents)}.`
                : "Calcule e escolha a entrega acima. Pedidos maiores precisam de confirmação."}{" "}
            A produção leva de 5 a 8 dias úteis, mais o transporte dos Correios.
            Sem taxa extra de embalagem.
          </p>
        </section>
        <section className="checkout-section">
          <span className="eyebrow">
            {RESERVATION_ONLY ? "03 / SOLICITAÇÃO" : "03 / PAGAMENTO"}
          </span>
          <h2>
            {RESERVATION_ONLY
              ? "Sua seleção, com cuidado."
              : STRIPE_CHECKOUT
                ? "Pagamento seguro."
                : "Direto no Pix."}
          </h2>
          <p>
            {RESERVATION_ONLY
              ? "Salve sua solicitação para conferir disponibilidade, frete e prazo com a equipe. Nenhum pagamento será cobrado nesta etapa."
              : STRIPE_CHECKOUT
                ? "Ao finalizar, você será direcionado à Stripe para pagar com cartão. O pedido e a confirmação do pagamento ficam na sua conta."
                : "O QR Code e o Copia e Cola aparecem aqui após finalizar. Confira o recebedor e o valor no aplicativo do seu banco."}
          </p>
          {!RESERVATION_ONLY && !STRIPE_CHECKOUT && (
            <p className="checkout-card-note">Cartão ainda não disponível.</p>
          )}
          {unpricedCount > 0 && (
            <p role="status">
              Há produtos sob consulta. Defina os valores com o atendimento
              antes de pagar.
            </p>
          )}
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <button
            className="button button-ink checkout-submit"
            disabled={busy || !!currentOrder || !!unpricedCount || !totalCents}
          >
            {busy
              ? "Preparando seu pedido…"
              : currentOrder
                ? "Pedido salvo"
                : RESERVATION_ONLY
                  ? "Salvar solicitação ↗"
                  : STRIPE_CHECKOUT
                    ? "Finalizar e pagar com cartão ↗"
                    : "Finalizar pedido e gerar Pix ↗"}
          </button>
          <p className="checkout-disclosure">
            {RESERVATION_ONLY
              ? "A solicitação não confirma compra ou disponibilidade. Acompanhe sua conta e consulte a equipe antes de pagar."
              : STRIPE_CHECKOUT
                ? "Produtos e frete serão conferidos automaticamente. Seu pedido só será marcado como pago após a confirmação da Stripe. Acompanhe o pagamento e a entrega na sua conta."
                : "O estoque disponível fica reservado por 30 minutos. Gerar o código não confirma o recebimento. Não repita um pagamento já enviado."}
          </p>
        </section>
      </form>
      {currentOrder && (
        <section
          ref={paymentArea}
          className="checkout-payment-result"
          aria-label="Pagamento do pedido"
        >
          <div className="checkout-order-reference">
            <span>Pedido {currentOrder.id}</span>
            <strong>
              {RESERVATION_ONLY
                ? "Aguardando conferência da equipe"
                : "Aguardando pagamento"}
            </strong>
          </div>
          {!RESERVATION_ONLY && (
            <OrderPayment
              key={currentOrder.id}
              reservationId={currentOrder.id}
            />
          )}
          <Link className="text-link" href="/conta">
            Acompanhar na minha conta ↗
          </Link>
        </section>
      )}
      {order && !currentOrder && (
        <p role="status" className="checkout-section">
          {RESERVATION_ONLY
            ? "Sua seleção mudou. Revise e salve uma nova solicitação; a anterior continua no histórico."
            : STRIPE_CHECKOUT
              ? "Sua seleção mudou. Confira seus pedidos na conta antes de preparar uma nova compra."
              : "Sua seleção mudou. Revise e gere um novo pedido; não utilize o Pix anterior para esta nova seleção. O pedido anterior continua no histórico."}
        </p>
      )}
    </div>
  );
}
export default function Checkout() {
  const { items, changeQuantity } = useCart(),
    { profile, loading } = useAuth();
  return (
    <>
      <header className="checkout-heading">
        <Link className="text-link" href="/colecoes/solar-mode">
          ← Continuar escolhendo
        </Link>
        <span className="eyebrow">GEEK SWIM / CHECKOUT</span>
        <h1>
          Seu próximo capítulo.
          <br />
          <span>Quase seu.</span>
        </h1>
        <p>
          {RESERVATION_ONLY
            ? "Confira sua seleção e solicite disponibilidade e entrega."
            : "Confira sua seleção, escolha a entrega e prepare o pagamento."}
        </p>
      </header>
      {!items.length ? (
        <section className="checkout-section">
          <h2>Sua sacola está esperando.</h2>
          <p>Escolha suas peças antes de finalizar a compra.</p>
          <Link href="/colecoes/solar-mode" className="button button-ink">
            Explorar a coleção ↗
          </Link>
        </section>
      ) : (
        <div className="checkout-layout">
          {loading ? (
            <p role="status">Verificando sua conta…</p>
          ) : profile ? (
            <CheckoutOrder key={profile.id} profile={profile} />
          ) : (
            <CheckoutLogin />
          )}
          <aside className="checkout-summary" aria-label="Resumo do pedido">
            <div className="checkout-summary-title">
              <span className="eyebrow">SUA SELEÇÃO</span>
              <h2>Feito para pertencer.</h2>
            </div>
            <div className="checkout-items">
              {items.map((item) => (
                <article key={item.key}>
                  <div className="checkout-item-art">
                    <CatalogVisual product={item.product} sizes="96px" />
                  </div>
                  <div>
                    <h3>{item.product.name}</h3>
                    <p>
                      {productSelectionLabel(item.product)} {item.size}
                    </p>
                    <strong>
                      {item.product.priceCents == null
                        ? "Sob consulta"
                        : formatMoney(item.product.priceCents * item.quantity)}
                    </strong>
                    <div className="quantity">
                      <button
                        type="button"
                        aria-label={`Diminuir ${item.product.name}`}
                        onClick={() => changeQuantity(item.key, -1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Aumentar ${item.product.name}`}
                        disabled={
                          item.quantity >= 99 ||
                          (item.product.stock != null &&
                            items
                              .filter(
                                (other) => other.product.id === item.product.id,
                              )
                              .reduce(
                                (sum, other) => sum + other.quantity,
                                0,
                              ) >= item.product.stock)
                        }
                        onClick={() => changeQuantity(item.key, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <CartSummary />
          </aside>
        </div>
      )}
    </>
  );
}
