"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "@/data/products";
const CatalogContext = createContext<Product[] | null>(null);
export function CatalogProvider({
  products,
  children,
}: {
  products: Product[];
  children: ReactNode;
}) {
  const [live, setLive] = useState<{
    base: Product[];
    value: Product[];
  } | null>(null);
  useEffect(() => {
    let controller: AbortController | null = null;
    let refreshedAt = Date.now();
    function refresh(event?: Event) {
      if (
        document.visibilityState === "hidden" ||
        (event?.type !== "geek-swim:catalog-refresh" &&
          Date.now() - refreshedAt < 60000)
      )
        return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      void fetch("/api/catalog", { cache: "no-store", signal: current.signal })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json();
          if (!current.signal.aborted && Array.isArray(data.products)) {
            setLive({ base: products, value: data.products });
            refreshedAt = Date.now();
          }
        })
        .catch(() => {});
    }
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("geek-swim:catalog-refresh", refresh);
    return () => {
      window.clearInterval(timer);
      controller?.abort();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("geek-swim:catalog-refresh", refresh);
    };
  }, [products]);
  return (
    <CatalogContext.Provider
      value={live?.base === products ? live.value : products}
    >
      {children}
    </CatalogContext.Provider>
  );
}
export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("CatalogProvider is required");
  return catalog;
}
