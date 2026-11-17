export async function stripeCheckoutUrl(
  reservationId: string,
): Promise<string> {
  const response = await fetch("/api/payments/stripe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reservationId }),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error ||
        "Não foi possível abrir o pagamento. Seu pedido está salvo na conta.",
    );
  const target = new URL(data.url);
  if (
    target.protocol !== "https:" ||
    target.hostname !== "checkout.stripe.com" ||
    target.username ||
    target.password ||
    target.port
  )
    throw new Error("Link de pagamento inválido.");
  return target.href;
}
