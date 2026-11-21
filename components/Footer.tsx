import Image from "next/image";
import Link from "next/link";
import { LockKeyhole, MessageCircle, PackageCheck } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { BRAND_WHATSAPP } from "@/data/products";
import { merchant } from "@/data/merchant";
import { RESERVATION_ONLY, STRIPE_CHECKOUT } from "@/lib/commerce-mode";

const shoppingLinks = [
  ["/colecoes/solar-mode", "Coleção Solar Mode"],
  ["/departamento/feminino", "Feminino"],
  ["/departamento/masculino", "Masculino"],
  ["/presentes", "Guia de presentes"],
] as const;

const helpLinks = [
  ["/politicas?secao=entregas", "Frete e entrega"],
  ["/politicas?secao=trocas", "Trocas e devoluções"],
  ["/conta", "Meus pedidos"],
  ["/atendimento", "Atendimento"],
] as const;

const institutionalLinks = [
  ["/nossa-historia", "Nossa história"],
  ["/politicas?secao=reservas", "Como comprar"],
  ["/politicas?secao=privacidade", "Privacidade"],
  ["/politicas", "Todas as políticas"],
] as const;

function FooterNav({
  title,
  links,
}: {
  title: string;
  links: readonly (readonly [string, string])[];
}) {
  return (
    <nav className="premium-footer-nav" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} data-track={`footer:${href}`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  return (
    <footer className="site-footer premium-footer">
      <div className="section-wrap premium-footer-wrap">
        <div className="premium-footer-main">
          <div className="premium-footer-brand">
            <BrandLogo variant="default" size="lg" />
            <p>Moda gamer para vestir as histórias que você ama.</p>
            <div className="premium-footer-social">
              <a href="https://www.instagram.com/geekswimstore/" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Geek Swim, abre em nova aba">Instagram ↗</a>
              <a href={`https://wa.me/${BRAND_WHATSAPP}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da Geek Swim, abre em nova aba">WhatsApp ↗</a>
            </div>
          </div>
          <FooterNav title="Comprar" links={shoppingLinks} />
          <FooterNav title="Ajuda" links={helpLinks} />
          <FooterNav title="Geek Swim" links={institutionalLinks} />
        </div>

        <div className="premium-footer-assurance">
          <section className="premium-footer-payments" aria-labelledby="footer-payment-title">
            <h2 id="footer-payment-title">Formas de pagamento</h2>
            <div className="premium-footer-payment-brands" aria-label="Visa, Mastercard, Apple Pay e Pix">
              {[
                ["visa", "Visa"],
                ["mastercard", "Mastercard"],
                ["applepay", "Apple Pay"],
                ["pix", "Pix"],
              ].map(([file, label]) => (
                <span key={file} className="premium-footer-payment-brand">
                  <Image src={`/payment/${file}.svg`} alt={label} width={64} height={32} />
                </span>
              ))}
            </div>
            <p>
              {RESERVATION_ONLY
                ? "Confirme as condições e o pagamento com a equipe antes de concluir a compra."
                : STRIPE_CHECKOUT
                  ? "Cartões no checkout da Stripe. Apple Pay quando disponível; Pix, consulte o atendimento."
                  : "Pix por QR Code ou Copia e Cola na finalização do pedido."}
            </p>
          </section>

          <section className="premium-footer-trust" aria-labelledby="footer-trust-title">
            <h2 id="footer-trust-title">Compra com clareza</h2>
            <ul>
              <li><LockKeyhole aria-hidden="true" /> <span>Pagamento em ambiente protegido</span></li>
              <li><PackageCheck aria-hidden="true" /> <span>Pedido e rastreio na sua conta</span></li>
              <li><MessageCircle aria-hidden="true" /> <span>Atendimento antes e depois da compra</span></li>
            </ul>
          </section>
        </div>

        <div className="premium-footer-about">
          <p>A Geek Swim cria camisetas, babylooks e acessórios para quem vive games, animes e cultura pop. Conheça as peças da Solar Mode e encontre uma expressão do seu universo para vestir ou presentear.</p>
        </div>

        <div className="premium-footer-legal">
          <p>© {new Date().getFullYear()} Geek Swim. Todos os direitos reservados.</p>
          <p>{merchant.legalName} · CNPJ {merchant.cnpj}</p>
          <p>{merchant.address}</p>
        </div>
      </div>
    </footer>
  );
}
