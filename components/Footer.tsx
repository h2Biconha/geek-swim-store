import { getCatalogProducts } from "@/lib/server/catalog";
import Link from "next/link";
import BrandLogo from "./BrandLogo";
import ControllerDots from "./ControllerDots";
import FooterGroup from "./FooterGroup";
import { merchant } from "@/data/merchant";
import { BRAND_WHATSAPP } from "@/data/products";

const groups = [
  {
    title: "Explore",
    links: [
      ["/colecoes/solar-mode", "SOLAR MODE"],
      ["/colecoes/essenciais", "Essenciais"],
      ["/departamento/masculino", "Masculino"],
      ["/departamento/feminino", "Feminino"],
      ["/departamento/infantil", "Infantil"],
      ["/presentes", "Guia de Presentes"],
    ],
  },
  {
    title: "GEEK SWIM",
    links: [
      ["/nossa-historia", "Nossa História"],
      ["/atendimento", "Atendimento"],
      ["/conta", "Minha Conta"],
    ],
  },
  {
    title: "Políticas",
    links: [
      ["/politicas?secao=reservas", "Reservas & confirmação"],
      ["/politicas?secao=entregas", "Entregas & prazos"],
      ["/politicas?secao=trocas", "Trocas & devoluções"],
      ["/politicas?secao=privacidade", "Privacidade & dados"],
    ],
  },
];
export default async function Footer() {
  const hasKids = (await getCatalogProducts()).some(
    (product) => product.department === "infantil",
  );
  return (
    <footer className="site-footer">
      <div className="section-wrap">
        <div className="site-footer-invitation">
          <div>
            <span className="eyebrow">SEU UNIVERSO. SUA ASSINATURA.</span>
            <h2>Encontre a sua próxima peça.</h2>
          </div>
          <Link
            href="/colecoes/solar-mode"
            className="text-link"
            data-track="footer:discover"
          >
            Explorar o Drop 01 ↗
          </Link>
        </div>
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <Link
              href="/"
              aria-label="GEEK SWIM / início"
              data-track="footer:brand"
            >
              <BrandLogo size="md" variant="light" />
            </Link>
            <p>
              Identidade que veste.
              <br />
              Cuidado que fica.
            </p>
            <Link
              href="/atendimento"
              className="site-footer-help"
              data-track="footer:nova"
            >
              Fale com a gente ↗
            </Link>
          </div>
          {groups.map((group) => (
            <FooterGroup
              key={group.title}
              title={group.title}
              links={group.links.filter(
                ([href]) => !href.endsWith("infantil") || hasKids,
              )}
            />
          ))}
        </div>
        <p>
          {merchant.legalName} · CNPJ {merchant.cnpj}
          <br />
          {merchant.address}
          <br />
          <a
            href={`https://wa.me/${BRAND_WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Atendimento pelo WhatsApp ↗
          </a>
        </p>
        <div className="site-footer-bottom">
          <span>© 2026 GEEK SWIM.</span>
          <span className="site-footer-signature">
            <ControllerDots /> FEITO PARA PERTENCER.
          </span>
          <Link href="/politicas" data-track="footer:all-policies">
            Políticas da loja ↗
          </Link>
        </div>
      </div>
    </footer>
  );
}
