import type { MetadataRoute } from "next";
import { getCatalogProducts } from "@/lib/server/catalog";
import { absoluteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getCatalogProducts();
  const paths = [
    "/",
    "/colecoes/solar-mode",
    "/colecoes/essenciais",
    "/nossa-historia",
    "/atendimento",
    "/presentes",
    "/politicas",
    "/departamento/masculino",
    "/departamento/feminino",
    ...products.map((product) => `/produto/${product.slug}`),
  ];
  return paths.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
