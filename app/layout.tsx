import StoreChrome from "@/components/StoreChrome";
import "./pix.css";
import { Suspense } from "react";
import SkipToContent from "@/components/SkipToContent";
import type { Metadata } from "next";
import { siteUrl } from "@/lib/site-url";
import localFont from "next/font/local";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportWidget from "@/components/SupportWidget";
import AnalyticsProvider from "@/components/AnalyticsProvider";
import { CatalogProvider } from "@/context/CatalogContext";
import { getCatalogProducts } from "@/lib/server/catalog";
import "./globals.css";
import "./responsive.css";
import "./storefront.css";
import "./account.css";

const displayFont = localFont({
  src: "../public/fonts/space-grotesk-latin.woff2",
  weight: "300 700",
  variable: "--font-display",
  display: "swap",
});
const bodyFont = localFont({
  src: "../public/fonts/plus-jakarta-sans-latin.woff2",
  weight: "200 800",
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "GEEK SWIM — Moda gamer premium | SOLAR MODE",
  description:
    "Moda gamer premium: estilo, conforto e exclusividade. SOLAR MODE com apenas 10 unidades produzidas de cada peça.",
  openGraph: {
    title: "GEEK SWIM — Moda gamer premium | SOLAR MODE",
    description: "Vista sua identidade. Ocupe o seu espaço.",
    locale: "pt_BR",
    type: "website",
  },
};

async function StoreProviders({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalogProducts();
  return (
    <CatalogProvider products={catalog}>
      <AuthProvider>
        <CartProvider>
          <AnalyticsProvider>
            <SkipToContent />
            <Suspense fallback={<div className="nav-placeholder" />}>
              <Navbar />
            </Suspense>
            {children}
            <Suspense fallback={null}>
              <StoreChrome>
                <Footer />
                <SupportWidget />
              </StoreChrome>
            </Suspense>
          </AnalyticsProvider>
        </CartProvider>
      </AuthProvider>
    </CatalogProvider>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${displayFont.variable} ${bodyFont.variable}`}
    >
      <body>
        <Suspense
          fallback={
            <>
              <div className="nav-placeholder" />
              <main className="section-wrap" aria-busy="true">
                <p role="status">Carregando a loja…</p>
              </main>
            </>
          }
        >
          <StoreProviders>{children}</StoreProviders>
        </Suspense>
      </body>
    </html>
  );
}
