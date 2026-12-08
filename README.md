# Geek Swim — protótipo de loja

Protótipo inicial de uma vitrine para a marca Geek Swim. A página atual apresenta uma tela de abertura; este repositório não contém ainda um fluxo de compra implementado.

## Tecnologias

- Next.js 16 com App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Lucide React

## Executar localmente

Requisitos: Node.js 20.9 ou superior e npm.

```sh
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Verificar

```sh
npm run lint
npm run build
```

## Organização

- `app/`: rotas, layout e estilos globais
- `components/`: componentes de interface
- `context/`: estado compartilhado
- `data/`: conteúdo do catálogo
- `public/images/`: imagens

O projeto principal da loja Geek Swim, com documentação e funcionalidades ampliadas, está em [geek-swin-frontend](https://github.com/h2Biconha/geek-swin-frontend).
