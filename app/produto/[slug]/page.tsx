import { absoluteUrl } from "@/lib/site-url";
import { Suspense } from "react";
import Loading from "@/app/loading";
import { notFound } from "next/navigation";
import {
  products as seedProducts,
  getComplementaryProducts,
} from "@/data/products";
import { getCatalogProducts } from "@/lib/server/catalog";
import ProductInformation from "@/components/ProductInformation";
import ProductPurchase from "@/components/ProductPurchase";
import ProductCard from "@/components/ProductCard";
export function generateStaticParams() {
  return seedProducts.map((product) => ({ slug: product.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getCatalogProducts();
  const product = products.find((product) => product.slug === slug);
  return {
    title: product
      ? `${product.name} — GEEK SWIM`
      : "Peça não encontrada — GEEK SWIM",
    description: product?.description,
    alternates: { canonical: absoluteUrl(`/produto/${slug}`) },
    openGraph: {
      title: product?.name,
      description: product?.description,
      url: absoluteUrl(`/produto/${slug}`),
      images: product?.imageUrl ? [absoluteUrl(product.imageUrl)] : [],
    },
  };
}
async function PageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const products = await getCatalogProducts();
  const product = products.find((product) => product.slug === slug);
  if (!product) notFound();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.id,
    brand: { "@type": "Brand", name: "GEEK SWIM" },
    ...(product.imageUrl ? { image: [absoluteUrl(product.imageUrl)] } : {}),
    ...(product.priceCents != null
      ? {
          offers: {
            "@type": "Offer",
            url: absoluteUrl(`/produto/${product.slug}`),
            priceCurrency: "BRL",
            price: (product.priceCents / 100).toFixed(2),
            ...(product.stock === 0
              ? { availability: "https://schema.org/OutOfStock" }
              : product.stock != null
                ? { availability: "https://schema.org/InStock" }
                : {}),
          },
        }
      : {}),
  };
  return (
    <main
      className="product-page section-wrap maison-product-page"
      id="conteudo"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <ProductPurchase key={product.id} product={product} />
      <ProductInformation product={product} />
      <section className="complete-silhouette">
        <span className="eyebrow">CURADORIA / EM BOA COMPANHIA</span>
        <h2>Complete a Silhueta</h2>
        <div className="product-grid">
          {getComplementaryProducts(product, 3, products).map((suggestion) => (
            <ProductCard key={suggestion.id} product={suggestion} />
          ))}
        </div>
      </section>
    </main>
  );
}

// URL parameters stream beneath a page boundary so navigation can show feedback immediately.
export default function Page(props: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<Loading />}>
      <PageContent {...props} />
    </Suspense>
  );
}
