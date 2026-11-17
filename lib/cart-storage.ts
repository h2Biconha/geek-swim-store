export type StoredCartItem = {
  key: string;
  productId: string;
  size: string;
  quantity: number;
};
export type StoredCart = {
  version: 2;
  items: StoredCartItem[];
  settledOrderIds: string[];
};

/** Browser storage is untrusted and may contain data from older versions. */
export function readCartItems(value: unknown): StoredCartItem[] {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "version" in value &&
    value.version === 2 &&
    "items" in value
  )
    value = value.items;
  if (!Array.isArray(value)) return [];
  const keys = new Set<string>();
  return value
    .flatMap((entry: unknown) => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as Record<string, unknown>;
      if (
        typeof item.key !== "string" ||
        !item.key ||
        keys.has(item.key) ||
        typeof item.productId !== "string" ||
        typeof item.size !== "string" ||
        typeof item.quantity !== "number" ||
        !Number.isFinite(item.quantity) ||
        item.quantity < 1
      )
        return [];
      keys.add(item.key);
      return [
        {
          key: item.key,
          productId: item.productId,
          size: item.size,
          quantity: Math.min(99, Math.floor(item.quantity)),
        },
      ];
    })
    .slice(0, 100);
}

export function readCartState(value: unknown): StoredCart {
  const ids =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "settledOrderIds" in value
      ? value.settledOrderIds
      : [];
  return {
    version: 2,
    items: readCartItems(value),
    settledOrderIds: Array.isArray(ids)
      ? [
          ...new Set(
            ids.filter(
              (id): id is string =>
                typeof id === "string" && /^GS-[A-F0-9]{8}$/.test(id),
            ),
          ),
        ].slice(-100)
      : [],
  };
}

/** Remove only the purchased snapshot; preserve quantities added after checkout. */
export function settlePaidCart(
  value: unknown,
  orderId: string,
  snapshot: unknown,
): StoredCart {
  const current = readCartState(value);
  if (
    !/^GS-[A-F0-9]{8}$/.test(orderId) ||
    current.settledOrderIds.includes(orderId)
  )
    return current;
  const purchased = readCartItems(snapshot);
  return {
    version: 2,
    settledOrderIds: [...current.settledOrderIds, orderId].slice(-100),
    items: current.items.flatMap((item) => {
      const match = purchased.find(
        (paid) =>
          paid.key === item.key &&
          paid.productId === item.productId &&
          paid.size === item.size,
      );
      const quantity = item.quantity - (match?.quantity || 0);
      return quantity > 0 ? [{ ...item, quantity }] : [];
    }),
  };
}
