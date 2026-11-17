"use client";
import AdminProductAnalytics from "./AdminProductAnalytics";
import AdminPixQuotes from "./AdminPixQuotes";
import AdminOperations from "./AdminOperations";
import {
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Search,
  LogOut,
  Package,
  ImagePlus,
  ShieldCheck,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import type { ManagedProduct, CatalogStatus } from "@/lib/server/catalog";
import type { Product } from "@/data/products";
import { productPrice } from "@/data/products";
import Modal from "@/components/Modal";

type Draft = {
  colorOptions: string;
  sizeOptions: string;
  selectionLabel: "Tamanho" | "Variação";
  imageOptions: Record<string, string>;
  catalogNumber: string;
  collectionSlug: Product["collectionSlug"];
  featuredRank: string;
  imageKind: "photo" | "mockup";
  fit: Product["fit"];
  tone: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  price: string;
  stock: string;
  sizes: string;
  collectionType: Product["collectionType"];
  category: Product["category"];
  department: Product["department"];
  visual: Product["visual"];
  finish: string;
  material: string;
  status: CatalogStatus;
  images: string[];
};
const empty: Draft = {
  colorOptions: "",
  sizeOptions: "",
  selectionLabel: "Tamanho",
  imageOptions: {},
  catalogNumber: "",
  collectionSlug: "solar-mode",
  featuredRank: "",
  imageKind: "mockup",
  fit: "oversized",
  tone: "",
  name: "",
  slug: "",
  subtitle: "",
  description: "",
  price: "",
  stock: "",
  sizes: "PP, P, M, G, GG",
  collectionType: "drop",
  category: "camisetas",
  department: "unissex",
  visual: "tee",
  finish: "",
  material: "",
  status: "draft",
  images: [],
};
const labels = {
  published: "Publicado",
  draft: "Rascunho",
  archived: "Excluído da loja",
};
async function api(url: string, method = "GET", body?: unknown) {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "Não foi possível concluir.");
  return result;
}
function priceInCents(price: string) {
  if (!price.trim()) return null;
  const normalized = price.includes(",")
    ? price.replace(/[.\s]/g, "").replace(",", ".")
    : price.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized))
    throw new Error("Confira o preço. Exemplo: 199,90.");
  return Math.round(Number(normalized) * 100);
}
function draftOf(product: ManagedProduct): Draft {
  return {
    colorOptions: product.colorOptions?.join(", ") || "",
    sizeOptions: product.sizeOptions?.join(", ") || "",
    selectionLabel: product.selectionLabel || "Tamanho",
    imageOptions: Object.fromEntries(
      product.gallery.flatMap((photo) =>
        photo.imageUrl ? [[photo.imageUrl, photo.variant || ""]] : [],
      ),
    ),
    catalogNumber: product.catalogNumber,
    collectionSlug: product.collectionSlug,
    featuredRank:
      product.featuredRank == null ? "" : String(product.featuredRank),
    imageKind: product.imageKind || "photo",
    fit: product.fit,
    tone: product.tone,
    name: product.name,
    slug: product.slug,
    subtitle: product.subtitle,
    description: product.description,
    price:
      product.priceCents == null
        ? ""
        : (product.priceCents / 100).toFixed(2).replace(".", ","),
    stock: product.stock == null ? "" : String(product.stock),
    sizes: product.sizes.join(", "),
    collectionType: product.collectionType,
    category: product.category,
    department: product.department,
    visual: product.visual,
    finish: product.finish,
    material: product.material,
    status: product.status,
    images: product.gallery.flatMap((image) =>
      image.imageUrl ? [image.imageUrl] : [],
    ),
  };
}
export default function AdminPanel({
  admin,
  initialProducts,
}: {
  admin: { id: string; email: string };
  initialProducts: ManagedProduct[];
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("active");
  const [editing, setEditing] = useState<ManagedProduct | "new" | null>(null),
    [draft, setDraft] = useState<Draft>({ ...empty });
  const [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState("");
  const [deleting, setDeleting] = useState<ManagedProduct | null>(null),
    [passwordOpen, setPasswordOpen] = useState(false);
  const editor = useRef<HTMLElement>(null),
    file = useRef<HTMLInputElement>(null);
  const locked = busy || uploading;
  const filtered = useMemo(
    () =>
      products.filter(
        (product) =>
          (filter === "active"
            ? product.status !== "archived"
            : product.status === filter) &&
          `${product.name} ${product.id} ${product.slug}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [products, query, filter],
  );
  function field<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  async function refresh() {
    setProducts((await api("/api/admin/products")).products);
    router.refresh();
    window.dispatchEvent(new Event("geek-swim:catalog-refresh"));
  }
  function edit(product: ManagedProduct | "new") {
    setEditing(product);
    setDraft(product === "new" ? { ...empty, images: [] } : draftOf(product));
    setError("");
    setFeedback("");
    requestAnimationFrame(() =>
      editor.current?.scrollIntoView({ behavior: "instant", block: "start" }),
    );
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || locked) return;
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      const body = {
        ...draft,
        colorOptions: draft.colorOptions.trim()
          ? draft.colorOptions
              .split(",")
              .map((v) => v.trim())
              .filter(Boolean)
          : null,
        sizeOptions: draft.sizeOptions.trim()
          ? draft.sizeOptions
              .split(",")
              .map((v) => v.trim())
              .filter(Boolean)
          : null,
        imageVariants: draft.images.map((url) => draft.imageOptions[url] || ""),
        priceCents: priceInCents(draft.price),
        featuredRank:
          draft.featuredRank.trim() === "" ? null : Number(draft.featuredRank),
        stock: draft.stock.trim() === "" ? null : Number(draft.stock),
        sizes: draft.sizes
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        ...(editing !== "new" ? { version: editing.version } : {}),
      };
      await api(
        editing === "new"
          ? "/api/admin/products"
          : `/api/admin/products/${editing.id}`,
        editing === "new" ? "POST" : "PATCH",
        body,
      );
      await refresh();
      setEditing(null);
      setFeedback(
        draft.status === "published"
          ? "Produto publicado. A loja já pode mostrar as alterações."
          : "Produto salvo.",
      );
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Não foi possível salvar.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length + draft.images.length > 6) {
      setError("Use até 6 imagens por produto.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      for (const image of files) {
        const body = new FormData();
        body.set("file", image);
        const response = await fetch("/api/admin/uploads", {
          method: "POST",
          body,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.error || "Não foi possível enviar a imagem.");
        setDraft((current) => ({
          ...current,
          images: [...current.images, result.url],
        }));
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Falha no envio.");
    } finally {
      setUploading(false);
    }
  }
  async function remove() {
    if (!deleting || locked) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/admin/products/${deleting.id}`, "DELETE", {
        version: deleting.version,
      });
      await refresh();
      setDeleting(null);
      if (editing !== "new" && editing?.id === deleting.id) setEditing(null);
      setFeedback(
        "Produto retirado da loja. Você pode recuperá-lo em Excluídos.",
      );
    } catch (error) {
      setError(error instanceof Error ? error.message : "Falha ao excluir.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/api/admin/session", "DELETE");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Falha ao sair.");
      setBusy(false);
    }
  }
  async function password(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("confirmPassword")) {
      setError("As novas senhas não conferem.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/session", "PATCH", {
        currentPassword: form.get("currentPassword"),
        newPassword: form.get("newPassword"),
      });
      router.replace("/admin?senha=alterada");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível trocar a senha.",
      );
      setBusy(false);
    }
  }
  function moveImage(index: number, step: number) {
    const images = [...draft.images];
    [images[index], images[index + step]] = [
      images[index + step],
      images[index],
    ];
    field("images", images);
  }

  return (
    <div className="admin-console">
      <AdminOperations />
      <header className="admin-header">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> GEEK SWIM / ADMINISTRAÇÃO
          </span>
          <h1>
            Seu catálogo.
            <br />
            Seu controle.
          </h1>
          <p>{admin.email}</p>
        </div>
        <div className="admin-header-actions">
          <a className="button button-outline" href="#admin-analytics">
            Produtos mais vistos ↓
          </a>
          <a className="button button-outline" href="#admin-pix-title">
            Pedidos e pagamentos ↓
          </a>
          <Link
            className="button button-outline"
            href="/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver loja ↗
          </Link>
          <button
            className="button button-outline"
            onClick={() => {
              setPasswordOpen(true);
              setError("");
            }}
            disabled={locked}
          >
            Trocar senha
          </button>
          <button
            className="button button-ink"
            onClick={() => void logout()}
            disabled={locked}
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </header>
      <div className="admin-stats">
        <article>
          <span>Publicados</span>
          <strong>
            {
              products.filter((product) => product.status === "published")
                .length
            }
          </strong>
        </article>
        <article>
          <span>Rascunhos</span>
          <strong>
            {products.filter((product) => product.status === "draft").length}
          </strong>
        </article>
        <article>
          <span>Sem estoque</span>
          <strong>
            {
              products.filter(
                (product) =>
                  product.status === "published" && product.stock === 0,
              ).length
            }
          </strong>
        </article>
        <article>
          <span>Excluídos</span>
          <strong>
            {products.filter((product) => product.status === "archived").length}
          </strong>
        </article>
      </div>
      {feedback && (
        <p className="admin-feedback" role="status">
          {feedback}
        </p>
      )}
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <section className="admin-catalog" aria-labelledby="admin-products-title">
        <div className="admin-section-heading">
          <div>
            <span className="eyebrow">GERENCIAMENTO</span>
            <h2 id="admin-products-title">Produtos</h2>
          </div>
          <button
            className="button button-orange"
            disabled={locked}
            onClick={() => edit("new")}
          >
            <Plus size={18} />
            Novo produto
          </button>
        </div>
        <div className="admin-toolbar">
          <label>
            <Search size={17} />
            <span className="sr-only">Buscar produtos no painel</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome ou referência"
              maxLength={150}
            />
          </label>
          <div className="admin-filters" aria-label="Situação dos produtos">
            {[
              ["active", "Ativos"],
              ["published", "Publicados"],
              ["draft", "Rascunhos"],
              ["archived", "Excluídos"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="admin-product-list">
          {filtered.map((product) => (
            <article key={product.id}>
              <div className="admin-product-summary">
                <div className="admin-product-icon">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt=""
                      width={64}
                      height={76}
                      unoptimized
                    />
                  ) : (
                    <Package size={24} />
                  )}
                </div>
                <div>
                  <h3>{product.name}</h3>
                  <span className={`admin-badge admin-${product.status}`}>
                    {labels[product.status]}
                  </span>
                  <small>{product.id}</small>
                </div>
              </div>
              <div className="admin-product-price">
                <strong>{productPrice(product)}</strong>
                <span>
                  {product.stock == null
                    ? "Estoque sob consulta"
                    : `${product.stock} em estoque`}
                </span>
              </div>
              <div className="admin-row-actions">
                <button disabled={locked} onClick={() => edit(product)}>
                  {product.status === "archived"
                    ? "Editar / recuperar"
                    : "Editar"}
                </button>
                {product.status !== "archived" && (
                  <button
                    className="admin-delete"
                    disabled={locked}
                    onClick={() => {
                      setDeleting(product);
                      setError("");
                    }}
                  >
                    Excluir
                  </button>
                )}
              </div>
            </article>
          ))}
          {!filtered.length && (
            <p className="admin-empty">Nenhum produto nesta seleção.</p>
          )}
        </div>
      </section>
      <AdminProductAnalytics />
      <AdminPixQuotes />
      {editing && (
        <section
          ref={editor}
          className="admin-editor"
          aria-labelledby="product-editor-title"
        >
          <div className="admin-section-heading">
            <div>
              <span className="eyebrow">
                {editing === "new" ? "NOVO CADASTRO" : "EDIÇÃO DO CATÁLOGO"}
              </span>
              <h2 id="product-editor-title">
                {editing === "new" ? "Adicionar produto" : editing.name}
              </h2>
            </div>
            <button
              className="icon-button"
              aria-label="Fechar editor"
              disabled={locked}
              onClick={() => setEditing(null)}
            >
              <X size={20} />
            </button>
          </div>
          <form onSubmit={save}>
            <div className="admin-form-grid">
              <label>
                Nome do produto
                <input
                  required
                  minLength={3}
                  maxLength={150}
                  value={draft.name}
                  onChange={(event) => field("name", event.target.value)}
                />
              </label>
              <label>
                Endereço do produto (slug)
                <input
                  maxLength={180}
                  value={draft.slug}
                  onChange={(event) => field("slug", event.target.value)}
                  placeholder="Gerado pelo nome se ficar vazio"
                />
                <small>Usado em /produto/…</small>
              </label>
              <label>
                Preço em reais
                <input
                  inputMode="decimal"
                  value={draft.price}
                  onChange={(event) => field("price", event.target.value)}
                  placeholder="199,90"
                />
                <small>Vazio mantém “Sob consulta”.</small>
              </label>
              <label>
                Estoque disponível
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  value={draft.stock}
                  onChange={(event) => field("stock", event.target.value)}
                />
                <small>Vazio: consultar. Zero: indisponível.</small>
              </label>
              <label>
                Coleção
                <select
                  value={draft.collectionType}
                  onChange={(event) => {
                    const type = event.target.value as Draft["collectionType"];
                    field("collectionType", type);
                    field(
                      "collectionSlug",
                      type === "permanent" ? "essenciais" : "solar-mode",
                    );
                  }}
                >
                  <option value="drop">Drop 01</option>
                  <option value="permanent">Essenciais</option>
                </select>
              </label>
              <label>
                Categoria
                <select
                  value={draft.category}
                  onChange={(event) =>
                    field("category", event.target.value as Draft["category"])
                  }
                >
                  <option value="camisetas">Camisetas</option>
                  <option value="bermudas-shorts">Shorts & Bermudas</option>
                  <option value="acessorios">Acessórios</option>
                </select>
              </label>
              <label>
                Departamento
                <select
                  value={draft.department}
                  onChange={(event) =>
                    field(
                      "department",
                      event.target.value as Draft["department"],
                    )
                  }
                >
                  <option value="unissex">Unissex</option>
                  <option value="masculino">Masculino</option>
                  <option value="feminino">Feminino</option>
                  <option value="infantil">Infantil</option>
                </select>
              </label>
              <label>
                Situação
                <select
                  value={draft.status}
                  onChange={(event) =>
                    field("status", event.target.value as CatalogStatus)
                  }
                >
                  <option value="draft">Rascunho — não aparece na loja</option>
                  <option value="published">Publicado — aparece na loja</option>
                  <option value="archived">Excluído da loja</option>
                </select>
              </label>
              <label>
                Edição
                <select
                  value={draft.collectionSlug}
                  disabled={draft.collectionType === "permanent"}
                  onChange={(event) =>
                    field(
                      "collectionSlug",
                      event.target.value as Draft["collectionSlug"],
                    )
                  }
                >
                  {draft.collectionType === "permanent" ? (
                    <option value="essenciais">Essenciais</option>
                  ) : (
                    <option value="solar-mode">SOLAR MODE</option>
                  )}
                </select>
              </label>
              <label>
                Referência na coleção
                <input
                  maxLength={12}
                  value={draft.catalogNumber}
                  onChange={(event) =>
                    field("catalogNumber", event.target.value)
                  }
                />
              </label>
              <label>
                Ordem de destaque
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={draft.featuredRank}
                  onChange={(event) =>
                    field("featuredRank", event.target.value)
                  }
                />
                <small>1 aparece primeiro. Vazio: ordem padrão.</small>
              </label>
              <label>
                Modelagem
                <select
                  value={draft.fit}
                  onChange={(event) =>
                    field("fit", event.target.value as Draft["fit"])
                  }
                >
                  <option value="oversized">Oversized</option>
                  <option value="traditional">Tradicional</option>
                  <option value="babylook">Babylook acinturada</option>
                  <option value="cropped">Cropped</option>
                  <option value="longline">Long-Line</option>
                  <option value="accessory">Acessório</option>
                </select>
              </label>
              <label>
                Cor
                <input
                  maxLength={100}
                  value={draft.tone}
                  onChange={(event) => field("tone", event.target.value)}
                />
              </label>
              <label>
                Tipo das imagens
                <select
                  value={draft.imageKind}
                  onChange={(event) =>
                    field("imageKind", event.target.value as Draft["imageKind"])
                  }
                >
                  <option value="mockup">Mockups / simulações</option>
                  <option value="photo">Fotografias reais</option>
                </select>
              </label>
              <label>
                Selecionar por
                <select
                  value={draft.selectionLabel}
                  onChange={(event) =>
                    field(
                      "selectionLabel",
                      event.target.value as Draft["selectionLabel"],
                    )
                  }
                >
                  <option value="Tamanho">Tamanho</option>
                  <option value="Variação">Variação</option>
                </select>
              </label>
              {draft.selectionLabel === "Variação" && (
                <>
                  <label>
                    Cores (opcional)
                    <input
                      value={draft.colorOptions}
                      onChange={(event) =>
                        field("colorOptions", event.target.value)
                      }
                      placeholder="Preto, Marrom, Bege, Verde-lima"
                    />
                  </label>
                  <label>
                    Numerações por cor (opcional)
                    <input
                      value={draft.sizeOptions}
                      onChange={(event) =>
                        field("sizeOptions", event.target.value)
                      }
                      placeholder="33/34, 35/36, 37/38"
                    />
                    <small>
                      Preencha os dois campos para combinar cor e numeração.
                    </small>
                  </label>
                </>
              )}
              <label className="admin-wide">
                {draft.selectionLabel === "Variação"
                  ? "Variações disponíveis"
                  : "Tamanhos disponíveis"}
                <input
                  required
                  maxLength={400}
                  value={draft.sizes}
                  readOnly={Boolean(
                    draft.colorOptions.trim() && draft.sizeOptions.trim(),
                  )}
                  onChange={(event) => field("sizes", event.target.value)}
                  placeholder="P, M, G, GG ou Único"
                />
                <small>
                  Separe as opções por vírgula. Exemplo: P, M, G ou A1, A3, A5.
                </small>
              </label>
              <label className="admin-wide">
                Descrição curta
                <input
                  maxLength={300}
                  value={draft.subtitle}
                  onChange={(event) => field("subtitle", event.target.value)}
                />
              </label>
              <label className="admin-wide">
                Descrição completa
                <textarea
                  rows={5}
                  maxLength={5000}
                  required={draft.status === "published"}
                  minLength={draft.status === "published" ? 10 : undefined}
                  value={draft.description}
                  onChange={(event) => field("description", event.target.value)}
                />
              </label>
              <label>
                Material
                <input
                  maxLength={300}
                  value={draft.material}
                  onChange={(event) => field("material", event.target.value)}
                />
              </label>
              <label>
                Acabamento
                <input
                  maxLength={300}
                  value={draft.finish}
                  onChange={(event) => field("finish", event.target.value)}
                />
              </label>
              <label>
                Ilustração alternativa
                <select
                  value={draft.visual}
                  onChange={(event) =>
                    field("visual", event.target.value as Product["visual"])
                  }
                >
                  {[
                    ["tee", "Camiseta"],
                    ["overshirt", "Sobrecamisa"],
                    ["tank", "Regata"],
                    ["shorts", "Shorts"],
                    ["trousers", "Calça"],
                    ["cap", "Boné"],
                    ["bucket", "Bucket"],
                    ["bottle", "Garrafa"],
                    ["cup", "Copo"],
                    ["cup-handle", "Copo com alça"],
                    ["glasses", "Óculos"],
                    ["slides", "Chinelo"],
                    ["tote", "Bolsa"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <small>Usada quando o produto não tem fotos.</small>
              </label>
            </div>
            <fieldset className="admin-images">
              <legend>Fotos do produto</legend>
              <p>
                Até 6 imagens. JPG, PNG ou WebP, até 5 MB cada. A primeira é a
                capa.
              </p>
              <div className="admin-image-grid">
                {draft.images.map((url, index) => (
                  <figure key={url}>
                    <Image
                      src={url}
                      alt={`Imagem ${index + 1}`}
                      width={180}
                      height={200}
                      unoptimized
                    />
                    <figcaption>
                      {index === 0 ? "Capa" : `Imagem ${index + 1}`}
                    </figcaption>
                    {draft.selectionLabel === "Variação" && (
                      <label>
                        Variação da foto
                        <select
                          value={draft.imageOptions[url] || ""}
                          onChange={(event) =>
                            field("imageOptions", {
                              ...draft.imageOptions,
                              [url]: event.target.value,
                            })
                          }
                        >
                          <option value="">Todas</option>
                          {(draft.colorOptions.trim() || draft.sizes)
                            .split(",")
                            .map((value) => value.trim())
                            .filter(Boolean)
                            .map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                    <div>
                      <button
                        type="button"
                        aria-label={`Mover imagem ${index + 1} para antes`}
                        disabled={locked || index === 0}
                        onClick={() => moveImage(index, -1)}
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Mover imagem ${index + 1} para depois`}
                        disabled={locked || index === draft.images.length - 1}
                        onClick={() => moveImage(index, 1)}
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remover imagem ${index + 1}`}
                        disabled={locked}
                        onClick={() =>
                          field(
                            "images",
                            draft.images.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </figure>
                ))}
              </div>
              <input
                ref={file}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={(event) => void upload(event)}
              />
              <button
                type="button"
                className="button button-outline"
                disabled={locked || draft.images.length >= 6}
                onClick={() => file.current?.click()}
              >
                <ImagePlus size={18} />
                {uploading ? "Enviando imagens…" : "Enviar imagens"}
              </button>
            </fieldset>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <div className="admin-save-bar">
              <span>
                {draft.status === "published"
                  ? "Ao salvar, as alterações aparecem na loja."
                  : "O produto fica fora da vitrine enquanto não for publicado."}
              </span>
              <button
                type="button"
                className="button button-outline"
                disabled={locked}
                onClick={() => setEditing(null)}
              >
                Cancelar
              </button>
              <button className="button button-ink" disabled={locked}>
                {busy ? "Salvando…" : "Salvar produto"}
              </button>
            </div>
          </form>
        </section>
      )}
      {deleting && (
        <Modal
          title="EXCLUIR PRODUTO DA LOJA"
          onClose={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <h2>Retirar {deleting.name}?</h2>
          <p>
            O produto sairá da vitrine. O histórico de reservas é preservado, e
            você poderá recuperá-lo em Excluídos.
          </p>
          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
          <div className="admin-modal-actions">
            <button
              className="button button-outline"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Cancelar
            </button>
            <button
              className="button button-ink"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? "Excluindo…" : "Excluir da loja"}
            </button>
          </div>
        </Modal>
      )}
      {passwordOpen && (
        <Modal
          title="TROCAR SENHA ADMINISTRATIVA"
          onClose={() => {
            if (!busy) setPasswordOpen(false);
          }}
        >
          <form className="admin-password-form" onSubmit={password}>
            <label>
              Senha atual
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </label>
            <label>
              Nova senha
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
              />
            </label>
            <label>
              Confirmar nova senha
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
              />
            </label>
            <p>
              Use pelo menos 12 caracteres. Após a troca, entre novamente com a
              nova senha.
            </p>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <button className="button button-ink" disabled={busy}>
              {busy ? "Salvando…" : "Trocar senha e sair"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
