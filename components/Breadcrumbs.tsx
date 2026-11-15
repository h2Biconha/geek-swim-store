import Link from "next/link";
export type BreadcrumbItem = { label: string; href?: string };
export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return <nav className="breadcrumbs" aria-label="Migalhas de pão"><ol><li><Link href="/" data-track="breadcrumb:home">Início</Link></li>{items.map((item,index)=><li key={`${item.label}-${index}`}><span aria-hidden="true">›</span>{item.href?<Link href={item.href} data-track={`breadcrumb:${item.href}`}>{item.label}</Link>:<span aria-current="page">{item.label}</span>}</li>)}</ol></nav>;
}
