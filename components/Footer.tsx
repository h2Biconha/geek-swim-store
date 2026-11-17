import { merchant } from "@/data/merchant";

export default function Footer() {
  return (
    <footer className="site-footer site-footer-minimal">
      <div className="section-wrap">
        <p>CNPJ {merchant.cnpj}</p>
        <p>{merchant.neighborhood} · {merchant.city}</p>
      </div>
    </footer>
  );
}
