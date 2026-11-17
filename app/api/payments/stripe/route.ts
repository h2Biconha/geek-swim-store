import { NextRequest, NextResponse } from "next/server";
import { withStoreRequest } from "@/lib/server/store-database";
import { assertOrigin, requireCustomer, failure } from "@/lib/server/auth-http";
import { readJson } from "@/lib/server/request-security";
import { rateLimit } from "@/lib/server/accounts";
import {
  createStripeCheckout,
  stripeEnabled,
} from "@/lib/server/stripe-payments";
import { autoReleaseCheckoutPayment } from "@/lib/server/pix-quotes";
export async function POST(request: NextRequest) {
  return withStoreRequest(async () => {
    try {
      assertOrigin(request);
      const customer = await requireCustomer(request);
      await rateLimit("stripe:" + customer.id, 20);
      const body = await readJson(request, 2048);
      if (stripeEnabled() && typeof body.reservationId === "string")
        await autoReleaseCheckoutPayment(body.reservationId, customer.id);
      return NextResponse.json(
        await createStripeCheckout(
          typeof body.reservationId === "string" ? body.reservationId : "",
          customer.id,
        ),
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      return failure(error);
    }
  });
}
