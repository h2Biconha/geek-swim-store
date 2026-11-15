import {sizeChartById,sizeCharts} from './size-charts';
// Substitua pelo número comercial antes do lançamento.
export const BRAND_WHATSAPP = "5532999673451";
export type CollectionType = "drop" | "permanent";
export type CategoryLabel = "Camisetas & Regatas" | "Shorts & Bermudas" | "Acessórios & Presentes" | "Camisetas" | "Acessórios";
export type Department = "masculino" | "feminino" | "infantil" | "unissex";
export type GiftProfile = "namorado" | "namorada" | "filhos" | "familia";
export type Product = {
  selectionLabel?: "Tamanho" | "Variação";
  colorOptions?: string[];
  sizeOptions?: string[];
  featuredRank?: number | null;
  imageKind?: "photo" | "mockup";
  priceCents?: number | null;
  stock?: number | null;
  imageUrl?: string;
  collectionSlug: "verao-natal-brasil" | "solar-mode" | "essenciais";
  department: Department;
  giftProfiles: GiftProfile[];
  fit: "oversized" | "traditional" | "babylook" | "cropped" | "longline" | "accessory";
  technicalSheet: { supplier: string; finish: string; measurements: string; care: string };
  id: string;
  slug: string;
  name: string;
  collectionType: CollectionType;
  category: "camisetas" | "bermudas-shorts" | "acessorios";
  categoryLabel: CategoryLabel;
  storytelling: { idea:string; concept:string; edition:string };
  gallery: { id:string;label:string;view:"front"|"back"|"macro"|"fit"|"unboxing";description:string;imageUrl?:string;variant?:string }[];
  subtitle: string;
  finish: string;
  sizes: string[];
  description: string;
  visual: "tee" | "overshirt" | "trousers" | "cap" | "bottle" | "tote" | "tank" | "shorts" | "cup" | "cup-handle" | "glasses" | "bucket" | "slides";
  tone: string;
  material: string;
  catalogNumber: string;
  drop: string;
  line: string;
  accent: "cobalt" | "emerald" | "amber" | "violet";
  classification: string;
};

export const collectionNames = {
  drop: "DROP 01 // SOLAR MODE",
  permanent: "ESSENCIAIS // ACERVO PERMANENTE",
} as const;

const catalog: [string, string, CollectionType, CategoryLabel, Product["visual"], string, string][] = [
  [
    "gs-001",
    "Camiseta Heavy Oversized Boxy",
    "drop",
    "Camisetas & Regatas",
    "tee",
    "Bordado 3D + Etiqueta Interna DTF",
    "Silhueta boxy. Presença por inteiro."
  ],
  [
    "gs-002",
    "Camiseta Malhão Suedine Oversized",
    "drop",
    "Camisetas & Regatas",
    "tee",
    "DTG Alta Definição na Fibra + Etiqueta DTF",
    "Textura em foco. Liberdade na forma."
  ],
  [
    "gs-003",
    "Camiseta Heavy Oversized",
    "drop",
    "Camisetas & Regatas",
    "tee",
    "Bordado Minimalista + DTF Estratégico",
    "Volume que ocupa seu espaço."
  ],
  [
    "gs-005",
    "Camiseta Super Oversized",
    "drop",
    "Camisetas & Regatas",
    "tee",
    "DTG Integrado ao Algodão",
    "Expressão em uma silhueta ampla."
  ],
  [
    "gs-024",
    "Regata Machão",
    "drop",
    "Camisetas & Regatas",
    "tank",
    "Bordado Tonal no Peito + Etiqueta DTF",
    "Leveza de verão. Identidade por inteiro."
  ],
  [
    "gs-013",
    "Bermuda Moletom",
    "drop",
    "Shorts & Bermudas",
    "shorts",
    "Bordado na Barra + Etiqueta Interna DTF",
    "Conforto em movimento."
  ],
  [
    "gs-014",
    "Short Praia",
    "drop",
    "Shorts & Bermudas",
    "shorts",
    "Estampa Sublimática/DTF de Alta Resistência",
    "Do seu universo para o lado de fora."
  ],
  [
    "gs-016",
    "Copo Térmico HotPrinti Stark",
    "drop",
    "Acessórios & Presentes",
    "cup-handle",
    "Gravação a Laser Frente, Costas e Tampa (+6h gelado)",
    "Um presente com a sua assinatura."
  ],
  [
    "gs-018",
    "Óculos de Sol",
    "drop",
    "Acessórios & Presentes",
    "glasses",
    "Gravação a Laser na Haste, Lente, Caixinha e Pano de Limpeza",
    "Seu próprio filtro para o verão."
  ],
  [
    "gs-021",
    "Chinelo Nuvem",
    "drop",
    "Acessórios & Presentes",
    "slides",
    "Gravação a Laser no Solado/Tira",
    "Desacelere no seu próprio ritmo."
  ],
  [
    "gs-007",
    "Camiseta Tradicional Premium",
    "permanent",
    "Camisetas",
    "tee",
    "Monograma Bordado no Peito + Etiqueta Interna DTF",
    "O básico elevado ao padrão de grife para reuniões e dia a dia."
  ],
  [
    "gs-006",
    "Camiseta Long-Line",
    "permanent",
    "Camisetas",
    "tee",
    "DTF Minimalista na Barra + Etiqueta DTF",
    "Silhueta alongada urbana."
  ],
  [
    "gs-025",
    "Camiseta Tubular",
    "permanent",
    "Camisetas",
    "tee",
    "Bordado Tonal + Costura sem lateral",
    "Durabilidade e caimento clássico."
  ],
  [
    "gs-019",
    "Boné Snap",
    "permanent",
    "Acessórios",
    "cap",
    "Bordado Frontal 3D em Alta Densidade",
    "Assinatura visual imediata da marca."
  ],
  [
    "gs-020",
    "Chapéu Bucket",
    "permanent",
    "Acessórios",
    "bucket",
    "Bordado Minimalista",
    "Estilo streetwear atemporal."
  ],
  [
    "gs-017",
    "Copo Térmico Clássico",
    "permanent",
    "Acessórios",
    "cup",
    "Gravação a Laser Frente e Costas",
    "Indispensável no setup gamer ou escritório."
  ]
];

export const products: Product[] = catalog.map(([id, name, collectionType, category, visual, finish, subtitle], index) => {
  const number = collectionType === "drop" ? index + 1 : index - 9;
  return {
    id, name, collectionType, category: category.includes("Camisetas") ? "camisetas" : category.includes("Shorts") ? "bermudas-shorts" : "acessorios", categoryLabel: category, visual, finish, subtitle,
    storytelling: { idea:subtitle, concept:`A assinatura G-Infinity-S-D-pad traduz repertório digital em fluidez. Nesta peça, ${finish.toLowerCase()} constrói uma presença sutil; arte final e cores são confirmadas com a curadoria.`, edition:collectionType === "drop" ? "SOLAR MODE: verão, repertório geek e identidade própria." : "Essenciais: um pilar contínuo do guarda-roupa GEEK SWIM." },
    gallery: (["front","back","macro","fit"] as const).map((view,i)=>({id:`${id}-${view}`,view,label:["Frente","Costas","Detalhe do acabamento","Proporção & caimento"][i],description:"Estudo visual ilustrativo. Fotografias oficiais e detalhes finais serão apresentados pela curadoria."})),
    collectionSlug: collectionType === "drop" ? "solar-mode" : "essenciais",
    department: "unissex",
    giftProfiles: ["namorado", "namorada", "familia"],
    fit: name.includes("Oversized") ? "oversized" : name.includes("Long-Line") ? "longline" : visual === "tee" || visual === "tank" ? "traditional" : "accessory",
    technicalSheet: { supplier: "HotPrinti", finish, measurements: "Consulte a tabela específica desta peça no atendimento antes da reserva.", care: "Siga a etiqueta de conservação. Para gravações e bordados, confirme os cuidados específicos com a equipe." },
    slug: name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    sizes: sizeChartById[id] ? sizeCharts[sizeChartById[id]].rows.map(row=>row.size) : category === "Acessórios" || category === "Acessórios & Presentes"
      ? name === "Chinelo Nuvem" ? ["35/36", "37/38", "39/40", "41/42", "43/44"] : ["Único"]
      : ["PP", "P", "M", "G", "GG", "G1", "G2", "G3"],
    description: `${subtitle} ${collectionType === "drop"
      ? "Uma peça da coleção de época Verão & Natal Brasil, com tiragem limitada e identidade numerada."
      : "Um dos pilares do guarda-roupa GEEK SWIM. Linha contínua, disponível o ano inteiro para acompanhar a sua rotina."} Acabamento: ${finish}.`,
    tone: "Cores sob consulta",
    material: "Composição e medidas confirmadas no atendimento",
    catalogNumber: String(number).padStart(2, "0"),
    drop: collectionNames[collectionType],
    line: collectionType === "drop" ? "Tiragem Limitada" : "Linha Contínua",
    accent: (["cobalt", "emerald", "amber", "violet"] as const)[index % 4],
    classification: collectionType === "drop" ? "Coleção de época" : "Acervo permanente",
  };
});

export function productEdition(product: Product) {
  return product.collectionType === "drop"
    ? `${product.collectionSlug === "solar-mode" ? "SOLAR MODE" : "DROP 01"} // ITEM ${product.catalogNumber}`
    : "LINHA CONTÍNUA // SEMPRE DISPONÍVEL";
}

export function reservationLine(product: Product, size: string, quantity = 1) {
  return `• ${quantity}x ${product.name} | ${product.selectionLabel || "Tamanho"}: ${size} | ${product.drop} | ${productEdition(product)} | Ref. ${product.id} | Valor unitário: ${productPrice(product)}`;
}

export function reservationUrl(lines: string[]) {
  return `https://wa.me/${BRAND_WHATSAPP}?text=${encodeURIComponent([
    "Olá, GEEK SWIM! Quero reservar minha seleção:",
    ...lines,
    "Por favor, confirmem medidas, valores e prazo de entrega.",
  ].join("\n"))}`;
}

// futureDropsCatalog — DROP 02 // INVERNO & ALFAIATARIA PESADA
// [
//   "Moletom Canguru 3 Cabos", "Moletom Canguru 2 Cabos",
//   "Moletom Careca", "Moletom Cropped", "Calça Moletom",
//   "Gorro Lenhador", "Touca Pompom",
// ]
// Outras modelagens futuras: Camiseta Babylook, Camiseta Infantil,
// Camiseta Oversized PS, Camiseta Tradicional PS, Camiseta Tradicional Regular,
// Cropped Street, Regata Tradicional e Calça Legging.

export function getComplementaryProducts(product: Product, count=3, catalog=products) {
  return catalog.filter(candidate=>candidate.id!==product.id).sort((a,b)=>Number(a.category===product.category)-Number(b.category===product.category)).slice(0,count);
}

export function productPrice(product: Product) {
  return product.priceCents == null ? "Sob consulta" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(product.priceCents / 100);
}
