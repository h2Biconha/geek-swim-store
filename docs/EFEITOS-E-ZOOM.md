# Efeitos e zoom — GEEK SWIM

Implementado em 14/11/2026, usando o repositório oficial React Bits e o GSAP já instalado. Nenhum pacote ou fonte foi reinstalado.

## Efeitos implementados

- `AnimatedContent-TS-CSS` oficial, consultado diretamente pelo MCP e incorporado como código-fonte. `EditorialReveal` agora utiliza uma entrada com deslocamento de 12 px e escala de 0,985 para 1 em 500 ms, uma vez, sem loop. A opacidade mínima é 0,9; o conteúdo fica visível antes da hidratação.
- A entrada com escala aparece nos editoriais da home, painel de ateliê em Nossa História e seção de presente do Ritual & Unboxing. Substitui a entrada anterior, sem empilhar os dois efeitos. FadeContent foi preservado no projeto para outros usos.
- Zoom suave de 8,5% nos cards de produtos e 8% nos portais, com feedback também por foco. A arte do hero aproxima 5,5% ao hover.
- A imagem principal da galeria aproxima 14% ao hover e acompanha a posição do cursor como origem da transformação. A legenda e o botão permanecem estáveis.
- O modal da galeria passou a ter zoom funcional de 100% a 300%, em passos de 50%, com aproximação, afastamento, restauração e arraste limitado às bordas.
- Teclado no visualizador: `+`/`=`, `-`, setas para explorar e `Home` para restaurar. `Escape` fecha o modal e retorna o foco à galeria.
- Ao trocar a visualização da peça, o zoom retorna a 100% e o deslocamento é zerado.

Os efeitos de hover são limitados a dispositivos com ponteiro preciso e preferência de movimento normal. No celular, o zoom tem controles explícitos, com área mínima de 44 px, e suporte a Pointer Events para arraste. A ampliação manual continua disponível com movimento reduzido, mas sem a interpolação animada. As fontes principais da marca foram preservadas.

## Arquivos

Novos: `components/AnimatedContent.tsx`, `components/ProductZoom.tsx`, `app/storefront.css`, este relatório e `public/previews/zoom-effects-mobile.jpg`.

Alterados: `components/ProductGallery.tsx`, `components/EditorialReveal.tsx`, `app/layout.tsx`, `docs/REACT-BITS.md`. O Next acrescentou os caminhos gerados de `.next/zoom-effects` ao `tsconfig.json`.

AnimatedContent recebeu as mesmas adaptações necessárias à aplicação anterior: callbacks atualizados em efeito, HTML inicialmente visível, preferência de movimento reativa e limpeza do contexto GSAP. A licença em `docs/REACT-BITS-LICENSE.md` permanece válida e preservada.

Backups: `.react-bits-backup/zoom-effects/`. O registry, o MCP, as dependências e as credenciais não foram alterados.

## Validação

- Lint e TypeScript: aprovados.
- Build de produção em `.next/zoom-effects`: aprovado, 45 páginas geradas.
- Testes existentes `check-auth`, `check-social`, `check-nova` e `check-oidc`: aprovados no novo build. O aviso preexistente do Node sobre inferência ESM no teste OIDC permanece sem falha de teste.
- Navegador: 150% por botão; 200% por teclado; arraste confirmado pela transformação; limite em 300% com botão desativado; Home e Restaurar retornando a 100%; troca de imagem resetando o zoom; Escape e restauração de foco confirmados.
- Largura efetiva de 392 px: visualizador sem overflow horizontal, zoom a 200%, controles de pelo menos 44 px e navegação entre imagens preservada.
- Home, Nossa História e Ritual & Unboxing também foram abertos no novo build. Nenhum erro ou aviso foi capturado no console durante essa validação.

O arraste foi testado com mouse e o controle por teclado foi exercitado; não houve teste em um telefone físico nem medição de FPS/Lighthouse. As peças continuam sendo estudos ilustrativos, sem substituição por fotografias oficiais.

Site validado: `http://localhost:3039/`. Para experimentar o visualizador, abra um produto e clique em “Ampliar”.

Referência: [AnimatedContent do React Bits](https://reactbits.dev/animations/animated-content).
