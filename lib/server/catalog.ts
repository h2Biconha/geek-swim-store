import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { connection } from "next/server";
import { products as seed, type Product } from "@/data/products";
import { AccountError } from "./errors";
import { catalogDatabase } from "./catalog-db";
import { collectionTitles } from "@/data/collections";
import { solarGallery } from "@/lib/solar-gallery";

export type CatalogStatus = "draft" | "published" | "archived";
export type ManagedProduct = Product & {
  status: CatalogStatus;
  version: number;
  createdAt: number;
  updatedAt: number;
};
export function isStorefrontProduct(product: Product) {
  return product.collectionSlug === "solar-mode" && Boolean(product.imageUrl) && !/miami|vice[ -]?city/i.test(`${product.name} ${product.slug}`);
}
export const CATALOG_TAG = "geek-swim-catalog";
export async function readCatalog(
  includePrivate = false,
): Promise<ManagedProduct[]> {
  const rows = await (
    await catalogDatabase()
  )
    .prepare(
      `SELECT * FROM catalog_products ${includePrivate ? "" : "WHERE status='published'"} ORDER BY created_at,id`,
    )
    .all();
  return rows
    .map(
      (row) =>
        ({
          ...JSON.parse(String(row.payload)),
          status: row.status,
          version: Number(row.version),
          createdAt: Number(row.created_at),
          updatedAt: Number(row.updated_at),
        }) as ManagedProduct,
    )
    .sort((a, b) => (a.featuredRank ?? 1000) - (b.featuredRank ?? 1000));
}
export const getCatalogProducts = cache(async (): Promise<Product[]> => {
  // One current catalog per render request. A process-wide cache could retain an
  // archived/not-found product after recovery and leak stale prices into the basket.
  await connection();
  return (await readCatalog()).filter(isStorefrontProduct).map(solarGallery).map(
    ({ status, version, createdAt, updatedAt, ...product }) => {
      void status;
      void version;
      void createdAt;
      void updatedAt;
      return product;
    },
  );
});
const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function oneOf<T extends string>(
  value: unknown,
  choices: readonly T[],
  fallback: T,
): T {
  if (value === undefined) return fallback;
  if (!choices.includes(value as T))
    throw new AccountError("Opção do produto inválida.");
  return value as T;
}
export async function saveCatalogProduct(
  input: unknown,
  actor: string,
  id?: string,
): Promise<ManagedProduct> {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new AccountError("Produto inválido.");
  const data = input as Record<string, unknown>,
    db = await catalogDatabase();
  const previous = id
    ? (await readCatalog(true)).find((product) => product.id === id)
    : undefined;
  if (id && !previous) throw new AccountError("Produto não encontrado.", 404);
  if (previous && Number(data.version) !== previous.version)
    throw new AccountError(
      "Este produto foi atualizado em outra janela. Recarregue antes de salvar.",
      409,
    );
  const base = previous || seed[0];
  const name = text(data.name, 150);
  const slug = slugify(text(data.slug, 180) || name);
  if (name.length < 3 || slug.length < 3)
    throw new AccountError(
      "Informe nome e endereço do produto com pelo menos 3 caracteres.",
    );
  const priceCents =
    data.priceCents === null || data.priceCents === ""
      ? null
      : Number(data.priceCents);
  if (
    priceCents !== null &&
    (!Number.isSafeInteger(priceCents) ||
      priceCents < 0 ||
      priceCents > 100000000)
  )
    throw new AccountError("Preço inválido.");
  const stock =
    data.stock === null || data.stock === "" ? null : Number(data.stock);
  if (
    stock !== null &&
    (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000)
  )
    throw new AccountError("Estoque inválido.");
  if (
    !Array.isArray(data.sizes) ||
    !data.sizes.length ||
    data.sizes.length > 100 ||
    data.sizes.some(
      (value) =>
        typeof value !== "string" || !value.trim() || value.length > 20,
    )
  )
    throw new AccountError("Informe de 1 a 100 opções válidas.");
  function optionList(value: unknown): string[] | undefined {
    if (value === undefined || value === null) return undefined;
    if (
      !Array.isArray(value) ||
      !value.length ||
      value.length > 20 ||
      value.some(
        (item) =>
          typeof item !== "string" ||
          !item.trim() ||
          item.includes(" · ") ||
          item.length > 20,
      )
    )
      throw new AccountError("Confira as cores e numerações disponíveis.");
    return [...new Set(value.map((item) => String(item).trim()))];
  }
  const colorOptions = optionList(
    data.colorOptions === undefined
      ? previous?.colorOptions
      : data.colorOptions,
  );
  const sizeOptions = optionList(
    data.sizeOptions === undefined ? previous?.sizeOptions : data.sizeOptions,
  );
  if (Boolean(colorOptions) !== Boolean(sizeOptions))
    throw new AccountError("Informe cores e numerações em conjunto.");
  const sizes =
    colorOptions && sizeOptions
      ? colorOptions.flatMap((color) =>
          sizeOptions.map((size) => `${color} · ${size}`),
        )
      : [...new Set(data.sizes.map((value) => String(value).trim()))];
  if (sizes.length > 100 || sizes.some((value) => value.length > 20))
    throw new AccountError("As opções combinadas excedem o limite permitido.");
  const collectionType = oneOf(
    data.collectionType,
    ["drop", "permanent"] as const,
    base.collectionType,
  );
  const collectionSlug =
    collectionType === "permanent"
      ? "essenciais"
      : oneOf(
          data.collectionSlug,
          ["solar-mode", "verao-natal-brasil"] as const,
          previous?.collectionSlug === "verao-natal-brasil"
            ? "verao-natal-brasil"
            : "solar-mode",
        );
  const featuredRank =
    data.featuredRank === undefined
      ? (previous?.featuredRank ?? null)
      : data.featuredRank === null || data.featuredRank === ""
        ? null
        : Number(data.featuredRank);
  if (
    featuredRank !== null &&
    (!Number.isInteger(featuredRank) || featuredRank < 1 || featuredRank > 99)
  )
    throw new AccountError("A posição de destaque deve ser de 1 a 99.");
  const imageKind = oneOf(
    data.imageKind,
    ["photo", "mockup"] as const,
    previous?.imageKind || "photo",
  );
  const category = oneOf(
    data.category,
    ["camisetas", "bermudas-shorts", "acessorios"] as const,
    base.category,
  );
  const status = oneOf(
    data.status,
    ["draft", "published", "archived"] as const,
    "draft",
  );
  const department = oneOf(
    data.department,
    ["masculino", "feminino", "infantil", "unissex"] as const,
    "unissex",
  );
  const selectionLabel = oneOf(
    data.selectionLabel,
    ["Tamanho", "Variação"] as const,
    previous?.selectionLabel || "Tamanho",
  );
  const imageUrls =
    data.images === undefined
      ? previous?.gallery.map((image) => image.imageUrl).filter(Boolean) || []
      : data.images;
  if (
    !Array.isArray(imageUrls) ||
    imageUrls.length > 6 ||
    imageUrls.some(
      (url) =>
        typeof url !== "string" || !/^\/media\/[0-9a-f-]{36}\.webp$/.test(url),
    )
  )
    throw new AccountError("Use até 6 imagens enviadas pelo painel.");
  if (
    data.imageVariants !== undefined &&
    (!Array.isArray(data.imageVariants) ||
      data.imageVariants.length !== imageUrls.length ||
      data.imageVariants.some((value) => typeof value !== "string"))
  )
    throw new AccountError("Vincule uma variação válida a cada imagem.");
  const imageVariants = imageUrls.map((url, index) => {
    const variant =
      selectionLabel === "Variação"
        ? Array.isArray(data.imageVariants)
          ? data.imageVariants[index]
          : previous?.gallery.find((photo) => photo.imageUrl === url)?.variant
        : undefined;
    if (variant && !sizes.includes(variant) && !colorOptions?.includes(variant))
      throw new AccountError(
        "Uma das fotos está vinculada a uma variação que não existe.",
      );
    return variant || undefined;
  });
  const productId = previous?.id || `gs-${randomUUID()}`;
  const description = text(data.description, 5000);
  if (status === "published" && description.length < 10)
    throw new AccountError("Adicione uma descrição antes de publicar.");
  const product: Product = {
    ...base,
    id: productId,
    slug,
    name,
    priceCents,
    stock,
    department,
    collectionType,
    category,
    featuredRank,
    imageKind,
    selectionLabel,
    catalogNumber:
      text(data.catalogNumber, 12) ||
      previous?.catalogNumber ||
      String(
        (await readCatalog(true)).filter(
          (item) => item.collectionSlug === collectionSlug,
        ).length + 1,
      ).padStart(2, "0"),
    fit:
      category === "acessorios"
        ? "accessory"
        : oneOf(
            data.fit,
            [
              "oversized",
              "traditional",
              "babylook",
              "cropped",
              "longline",
              "accessory",
            ] as const,
            previous?.fit || "traditional",
          ),
    giftProfiles:
      department === "infantil"
        ? ["filhos", "familia"]
        : department === "feminino"
          ? ["namorada", "familia"]
          : department === "masculino"
            ? ["namorado", "familia"]
            : ["namorado", "namorada", "familia"],
    collectionSlug,
    categoryLabel:
      category === "camisetas"
        ? collectionType === "drop"
          ? "Camisetas & Regatas"
          : "Camisetas"
        : category === "bermudas-shorts"
          ? "Shorts & Bermudas"
          : collectionType === "drop"
            ? "Acessórios & Presentes"
            : "Acessórios",
    description,
    subtitle: text(data.subtitle, 300),
    finish: text(data.finish, 300),
    material: text(data.material, 300),
    sizes,
    colorOptions,
    sizeOptions,
    line:
      collectionSlug === "solar-mode"
        ? "Edição SOLAR MODE"
        : collectionType === "drop"
          ? "Tiragem Limitada"
          : "Linha Contínua",
    drop: collectionTitles[collectionSlug],
    tone: text(data.tone ?? previous?.tone, 100) || "Cores sob consulta",
    visual: oneOf(
      data.visual,
      [
        "tee",
        "overshirt",
        "trousers",
        "cap",
        "bottle",
        "tote",
        "tank",
        "shorts",
        "cup",
        "cup-handle",
        "glasses",
        "bucket",
        "slides",
      ] as const,
      base.visual,
    ),
    imageUrl: imageUrls[0] as string | undefined,
    storytelling: {
      idea: text(data.subtitle, 300),
      concept: description,
      edition:
        collectionSlug === "solar-mode"
          ? "SOLAR MODE: verão, repertório geek e liberdade para vestir sua identidade."
          : collectionType === "drop"
            ? "Verão & Natal Brasil: edição limitada GEEK SWIM."
            : "Essenciais: linha contínua GEEK SWIM.",
    },
    technicalSheet: {
      ...base.technicalSheet,
      supplier:
        text(data.supplier, 150) ||
        previous?.technicalSheet.supplier ||
        "A confirmar",
      finish: text(data.finish, 300),
      measurements:
        text(data.measurements, 500) ||
        previous?.technicalSheet.measurements ||
        "Tabela específica a confirmar no atendimento.",
      care:
        text(data.care, 500) ||
        previous?.technicalSheet.care ||
        "Siga a etiqueta de conservação.",
    },
  };
  if (imageUrls.length)
    product.gallery = imageUrls.map((url, index) => ({
      id: `${productId}-image-${index}`,
      label:
        text(
          Array.isArray(data.imageLabels)
            ? data.imageLabels[index]
            : previous?.gallery.find((photo) => photo.imageUrl === url)?.label,
          100,
        ) || `Imagem ${index + 1}`,
      view: oneOf(
        Array.isArray(data.imageViews)
          ? data.imageViews[index]
          : previous?.gallery.find((photo) => photo.imageUrl === url)?.view,
        ["front", "back", "macro", "fit", "unboxing"] as const,
        "front",
      ),
      description: name,
      imageUrl: String(url),
      ...(imageVariants[index] ? { variant: imageVariants[index] } : {}),
    }));
  else
    product.gallery = [
      {
        id: `${productId}-front`,
        label: "Visualização ilustrativa",
        view: "front",
        description: name,
      },
    ];
  const now = Date.now();
  await db.exec("BEGIN IMMEDIATE");
  try {
    if (previous) {
      const result = await db
        .prepare(
          "UPDATE catalog_products SET slug=?,payload=?,status=?,version=version+1,updated_at=? WHERE id=? AND version=?",
        )
        .run(
          slug,
          JSON.stringify(product),
          status,
          now,
          productId,
          previous.version,
        );
      if (!result.changes)
        throw new AccountError(
          "Produto alterado por outra sessão. Recarregue.",
          409,
        );
    } else
      await db
        .prepare("INSERT INTO catalog_products VALUES(?,?,?,?,1,?,?)")
        .run(productId, slug, JSON.stringify(product), status, now, now);
    await db
      .prepare(
        "INSERT INTO admin_audit(admin_id,action,product_id,created_at) VALUES(?,?,?,?)",
      )
      .run(actor, previous ? "update" : "create", productId, now);
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK");
    if (error instanceof Error && error.message.includes("UNIQUE"))
      throw new AccountError("Já existe um produto com este endereço.", 409);
    throw error;
  }
  return (await readCatalog(true)).find((item) => item.id === productId)!;
}
export async function archiveCatalogProduct(
  id: string,
  version: number,
  actor: string,
) {
  const db = await catalogDatabase();
  await db.exec("BEGIN IMMEDIATE");
  try {
    const result = await db
      .prepare(
        "UPDATE catalog_products SET status='archived',version=version+1,updated_at=? WHERE id=? AND version=?",
      )
      .run(Date.now(), id, version);
    if (!result.changes)
      throw new AccountError(
        "Produto não encontrado ou atualizado em outra janela.",
        409,
      );
    await db
      .prepare(
        "INSERT INTO admin_audit(admin_id,action,product_id,created_at) VALUES(?,'archive',?,?)",
      )
      .run(actor, id, Date.now());
    await db.exec("COMMIT");
  } catch (error) {
    await db.exec("ROLLBACK");
    throw error;
  }
}
