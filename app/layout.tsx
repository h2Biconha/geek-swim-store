import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Geek Swim Store",
  description: "Loja oficial Geek Swim.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
