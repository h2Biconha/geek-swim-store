import { NextRequest, NextResponse } from "next/server";
import { withStoreRequest } from "@/lib/server/store-database";
import { requireCustomer, failure } from "@/lib/server/auth-http";
import {
  customerOrder,
  cleanupExpiredOrders,
  rateLimit,
} from "@/lib/server/accounts";
import {
  reconcileStripePayment,
  stripeEnabled,
} from "@/lib/server/stripe-payments";
import { customerQuote, type PixQuote } from "@/lib/server/pix-quotes";
import { AccountError } from "@/lib/server/errors";
export async function GET(request: NextRequest) {
  return withStoreRequest(async () => {
    try {
      const customer = await requireCustomer(request);
      await cleanupExpiredOrders();
      const id = request.nextUrl.searchParams.get("reservationId") || "";
      let order = await customerOrder(id, customer.id),
        stripeChecked = false;
      if (
        stripeEnabled() &&
        !["paid", "preparing", "shipped", "completed"].includes(order.status)
      ) {
        await rateLimit("stripe-status:" + customer.id + ":" + id, 120);
        try {
          const result = await reconcileStripePayment(id, customer.id);
          order = result.order;
          stripeChecked = result.checked;
        } catch (error) {
          if (error instanceof AccountError) throw error;
          throw new AccountError(
            "Não foi possível consultar a Stripe agora. O pagamento ainda não foi atualizado; tente novamente.",
            503,
          );
        }
      }
      let quote: PixQuote | null = null;
      if (order.status === "request_prepared")
        try {
          quote = await customerQuote(id, customer.id);
        } catch (error) {
          if (!(error instanceof AccountError && error.status === 409))
            throw error;
        }
      return NextResponse.json(
        {
          state: order.status,
          paidAt: order.paidAt,
          totalCents: quote?.totalCents ?? null,
          stripeChecked,
        },
        { headers: { "Cache-Control": "no-store, private" } },
      );
    } catch (error) {
      return failure(error);
    }
  });
}
