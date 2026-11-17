import { withStoreRequest } from "@/lib/server/store-database";
import { revalidateTag, revalidatePath } from "next/cache";
import { CATALOG_TAG } from "@/lib/server/catalog";
import { NextRequest, NextResponse } from "next/server";
import {
  accountReservations,
  saveReservation,
  cleanupExpiredOrders,
  replayReservation,
  rateLimit,
  AccountError,
} from "@/lib/server/accounts";
import { assertOrigin, failure, requireCustomer } from "@/lib/server/auth-http";
import { readJson } from "@/lib/server/request-security";
import { readCatalog } from "@/lib/server/catalog";
import { autoReleaseCheckoutPayment } from "@/lib/server/pix-quotes";
import { prepareFixedOrderShipping } from "@/lib/server/fixed-shipping";
import { fixedShippingEnabled } from "@/lib/server/shipping-provider";
export async function GET(request: NextRequest) {
  return withStoreRequest(async () => {
    try {
      const profile = await requireCustomer(request);
      return NextResponse.json(
        { reservations: await accountReservations(profile.id) },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      return failure(error);
    }
  });
}
export async function POST(request: NextRequest) {
  return withStoreRequest(async () => {
    try {
      assertOrigin(request);
      const profile = await requireCustomer(request);
      await rateLimit("reservation:" + profile.id, 30);
      await cleanupExpiredOrders();
      const data = await readJson(request, 65536),
        previous = await replayReservation(profile.id, data.requestKey);
      if (previous) {
        await autoReleaseCheckoutPayment(previous.id, profile.id);
        return NextResponse.json(
          { reservation: previous },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      const products = await readCatalog();
      if (
        !Array.isArray(data.items) ||
        !data.items.length ||
        data.items.length > 100
      )
        throw new AccountError("Selecione de 1 a 100 itens.");
      const quantities = new Map<string, number>();
      for (const item of data.items) {
        if (
          !item ||
          typeof item !== "object" ||
          Array.isArray(item) ||
          typeof item.productId !== "string" ||
          typeof item.size !== "string" ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 99
        )
          throw new AccountError("Item ou quantidade inválida.");
        const product = products.find(
          (product) => product.id === item.productId,
        );
        if (!product || !product.sizes.includes(item.size))
          throw new AccountError(
            "Uma das peças ou opções não está no catálogo.",
          );
        const total = (quantities.get(product.id) || 0) + item.quantity;
        quantities.set(product.id, total);
        if (product.stock != null && total > product.stock)
          throw new AccountError(
            "Quantidade indisponível. Atualize sua sacola.",
          );
        item.name = product.name;
        item.unitPriceCents = product.priceCents ?? null;
      }
      const shippingItems = data.items.map((item) => ({
        product: products.find((product) => product.id === item.productId)!,
        quantity: item.quantity as number,
      }));
      const shipping =
        data.shippingServiceCode !== undefined &&
        process.env.GEEK_SWIM_FREE_SHIPPING !== "true"
          ? await (async () => {
              if (!fixedShippingEnabled())
                throw new AccountError(
                  "Esta modalidade de entrega não está disponível.",
                  409,
                );
              return prepareFixedOrderShipping(
                shippingItems,
                data.deliveryAddress,
                data.shippingServiceCode,
                data.shippingTableVersion,
                data.shippingPriceCents,
              );
            })()
          : undefined;
      const reservation = await saveReservation(profile.id, data, shipping);
      await autoReleaseCheckoutPayment(reservation.id, profile.id);
      revalidateTag(CATALOG_TAG, { expire: 0 });
      revalidatePath("/", "layout");
      return NextResponse.json(
        { reservation },
        { status: 201, headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      return failure(error);
    }
  });
}
