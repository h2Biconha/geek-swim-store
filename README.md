# geek-swim-store

Loja Geek Swim com Next.js App Router, TypeScript, Tailwind CSS, ESLint e lucide-react.

## Desenvolvimento

Requer Node.js 20.9 ou superior e npm instalado.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Verificação

```bash
npm run lint
npm run build
```

## Estrutura

- `app/`: rotas, layout e estilos globais.
- `components/`: logo, navbar, footer e cards.
- `data/`: catálogo de produtos e textos da marca.
- `context/`: estado do carrinho de compras.
- `public/images/`: imagens de roupas e produtos.

O alias `@/*` aponta para a raiz do projeto.
