"use client";
import { useCatalog } from "@/context/CatalogContext";
import { useAuth } from "@/context/AuthContext";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { cartTotals } from "@/lib/cart-totals";
import { type Product } from "@/data/products";
import { useLocalState } from "@/lib/local-state";
import { track } from "@/lib/analytics";
import {
  readCartItems,
  readCartState,
  settlePaidCart,
  type StoredCart,
  type StoredCartItem,
} from "@/lib/cart-storage";
import { productForSelection } from "@/lib/product-selection";
import { shippingBasketKey, type ShippingSelection } from "@/lib/shipping";
export type CartItem = {
  key: string;
  product: Product;
  size: string;
  quantity: number;
};
type StoredItem = StoredCartItem;
type CartState = {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  totalCents: number | null;
  unpricedCount: number;
  open: boolean;
  postalCode: string;
  setOpen: (open: boolean) => void;
  setPostalCode: (cep: string) => void;
  addItem: (product: Product, size: string) => void;
  changeQuantity: (key: string, amount: number) => void;
  shippingSelection: ShippingSelection | null;
  setShippingSelection: (selection: ShippingSelection | null) => void;
};
const CartContext = createContext<CartState | null>(null);
export function CartProvider({ children }: { children: ReactNode }) {
  const products = useCatalog();
  const [saved, setSaved] = useLocalState<StoredItem[] | StoredCart>(
    "geek_swim_cart",
    [],
  );
  const { profile, reservations } = useAuth();
  useEffect(() => {
    if (!profile) return;
    try {
      const raw = localStorage.getItem("geek_swim_checkout_request");
      if (!raw || raw.length > 20000) return;
      const checkout = JSON.parse(raw);
      if (checkout?.owner !== profile.id || !Array.isArray(checkout.cartItems))
        return;
      const paid = reservations.find(
        (order) =>
          order.id === checkout.orderId &&
          ["paid", "preparing", "shipped", "completed"].includes(order.status),
      );
      if (!paid) return;
      setSaved((current) =>
        settlePaidCart(current, paid.id, checkout.cartItems),
      );
      localStorage.removeItem("geek_swim_checkout_request");
    } catch {
      /* Keep the basket intact when browser storage is unavailable. */
    }
  }, [profile, reservations, setSaved]);
  const [postalCode, setPostalCode] = useLocalState<string>(
    "geek_swim_cart_cep",
    "",
  );
  const [open, setOpen] = useState(false);
  const [shipping, setShippingSelection] = useState<ShippingSelection | null>(
    null,
  );
  useEffect(() => {
    if (!shipping) return;
    const timer = setTimeout(
      () =>
        setShippingSelection((current) =>
          current === shipping ? null : current,
        ),
      Math.max(0, Date.parse(shipping.quote.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [shipping]);
  useEffect(() => {
    if (open) window.dispatchEvent(new Event("geek-swim:catalog-refresh"));
  }, [open]);
  const items: CartItem[] = readCartItems(saved).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const product = products.find((product) => product.id === item.productId);
    if (
      !product ||
      !product.sizes.includes(item.size) ||
      !Number.isFinite(item.quantity) ||
      item.quantity < 1
    )
      return [];
    return [
      {
        key: item.key,
        product: productForSelection(product, item.size),
        size: item.size,
        quantity: Math.min(99, Math.floor(item.quantity)),
      },
    ];
  });
  function addItem(product: Product, size: string) {
    const latest = products.find((item) => item.id === product.id);
    if (!latest) return;
    product = latest;
    if (!product.sizes.includes(size) || product.stock === 0) return;
    const key = crypto.randomUUID();
    setSaved((previous) => {
      const current = readCartItems(previous);
      if (
        product.stock != null &&
        current
          .filter((item) => item.productId === product.id)
          .reduce((sum, item) => sum + item.quantity, 0) >= product.stock
      )
        return previous;
      const exists = current.find(
        (item) => item.productId === product.id && item.size === size,
      );
      return {
        ...readCartState(previous),
        items: exists
          ? current.map((item) =>
              item.key === exists.key
                ? { ...item, quantity: Math.min(99, item.quantity + 1) }
                : item,
            )
          : [...current, { key, productId: product.id, size, quantity: 1 }],
      };
    });
    track("add_to_cart", {
      product_id: product.id,
      collection: product.collectionType,
      size,
      quantity: 1,
    });
  }
  function changeQuantity(key: string, amount: number) {
    const target = items.find((item) => item.key === key);
    if (!target || !Number.isInteger(amount)) return;
    if (
      amount > 0 &&
      target.product.stock != null &&
      items
        .filter((item) => item.product.id === target.product.id)
        .reduce((sum, item) => sum + item.quantity, 0) +
        amount >
        target.product.stock
    )
      return;
    setSaved((current) => ({
      ...readCartState(current),
      items: readCartItems(current)
        .map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: Math.min(99, Math.max(0, item.quantity + amount)),
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    }));
  }
  const shippingKey = shippingBasketKey(
    items.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
    })),
    typeof postalCode === "string" ? postalCode : "",
  );
  const shippingSelection =
    shipping?.basketKey === shippingKey ? shipping : null;
  return (
    <CartContext.Provider
      value={{
        items,
        ...cartTotals(items),
        open,
        setOpen,
        postalCode: typeof postalCode === "string" ? postalCode : "",
        setPostalCode,
        addItem,
        changeQuantity,
        shippingSelection,
        setShippingSelection,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart requires CartProvider");
  return cart;
}
