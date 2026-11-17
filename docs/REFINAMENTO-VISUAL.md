# Missão 2 — refinamento visual GEEK SWIM

Concluído em 14/11/2026, preservando as alterações e a integração da primeira missão.

## Resultado implementado

- Hero com composição editorial mais definida: superfície com luz, numeração de edição, coordenada gráfica, legenda separada e hierarquia tipográfica refinada. O título e a ação principal continuam imediatamente visíveis.
- SpotlightCard reutilizado na arte do hero, em laranja discreto, sem loop ambiente. O ornamento circular recebe parallax de apenas 28 px, exclusivamente em desktop com hover e sem preferência por movimento reduzido.
- ScrollReveal TypeScript/CSS do React Bits incorporado pelo método manual oficial, a partir do registry. `EditorialHeading` padroniza entrada por palavras: 360 ms, intervalo de 18 ms, deslocamento de 8 px, opacidade mínima 0,85, sem blur, rotação ou scrub. O texto permanece legível durante todo o efeito.
- Cards de produto com iluminação de superfície, sombra discreta, transição mais suave da ilustração, título com sublinhado progressivo e feedback também no foco. Os links não se movem; não há listeners ou engine de animação por produto.
- Portais de departamentos com índice editorial, enquadramento consistente e ação circular reconhecível.
- Editoriais da home com dois materiais: papel claro no ritual e tinta escura na história; cores de texto adaptadas para manter contraste.
- Páginas internas com abertura, linha de assinatura laranja, espaçamentos e títulos consistentes.
- História com painel de compromisso de ateliê, divisores e marcos visuais da linha do tempo. Ritual com cards, numeração e material de embalagem mais definidos.
- Presentes, atendimento, conta, políticas e produto receberam ajustes de superfície, estados selecionados, bordas e legibilidade. Botões, navegação e convite do rodapé compartilham feedback visual.
- Ajustes mobile no tamanho do título, enquadramento da peça, legenda, portais, espaços e ações. Nenhum controle de compra foi condicionado a hover.

## Integração e catálogo

Não houve instalação de pacotes, atualização de dependências, reinicialização shadcn ou alteração do registry/MCP. GSAP, Tailwind, fontes e cores principais foram preservados.

O teste existente de comunicação MCP passou. Na retomada, as ferramentas MCP shadcn ficaram disponíveis diretamente nesta conversa: `get_project_registries` confirmou `@react-bits`, e `search_items_in_registries` consultou ScrollReveal com sucesso. A checklist MCP também foi consultada. Não é necessário reiniciar novamente o aplicativo para usar o servidor nesta sessão.

Componentes anteriores: FadeContent e SpotlightCard. Novo componente efetivamente usado: ScrollReveal. A licença existente permanece em `docs/REACT-BITS-LICENSE.md`.

| Alternativa avaliada | Decisão |
| --- | --- |
| ScrollReveal | Selecionado: usa o GSAP existente e permite movimento breve sem desfoque. |
| SplitText | Não incorporado: exigiria `@gsap/react`; a necessidade foi atendida sem nova dependência. |
| AnimatedContent | Não incorporado: sobreposição com FadeContent e com as entradas já disponíveis. |
| Magnet | Não incorporado: movimentar alvos de clique não beneficia os fluxos desta loja. |
| Backgrounds contínuos / WebGL / tilt nos produtos | Não acrescentados: concorrência visual e custo sem benefício claro para a compra. |

ScrollReveal recebeu nível semântico configurável de heading e tipografia herdada. Foi removido o estado redundante de montagem do código original. O efeito usa `gsap.matchMedia`, reverte estilos ao mudar a preferência de movimento e libera `will-change` ao terminar.

SpotlightCard recebeu suspensão de frames fora da tela e correção da passagem de foco entre links internos. FadeContent/EditorialReveal existentes foram mantidos, sem sobrepor duas entradas ao mesmo título.

## Auditoria e páginas afetadas

| Área | Oportunidade identificada | Implementação |
| --- | --- | --- |
| Home `/` | Superfícies planas, pouca diferenciação editorial e hierarquia pouco articulada entre seções. | Hero, portais, títulos, cards e editoriais refinados. |
| Coleções `/colecoes/*` | Aberturas genéricas e seleção pouco distinta. | PageIntro compartilhado, catálogo, cards e filtros refinados. |
| Departamentos `/departamento/*` | Consistência visual e estado vazio infantil. | Aberturas e cards compartilhados; informação infantil preservada. |
| Produtos `/produto/*` | Profundidade da galeria e feedback do catálogo relacionado. | Superfície da galeria, legenda, seleção das miniaturas e CTA; tamanhos e compra continuam estáveis. |
| `/presentes` | Promessa, filtros por perfil e dedicatória poderiam ter mais unidade. | Materiais, borda de destaque e estados de seleção. |
| `/nossa-historia` | Texto longo com pouca variação de ritmo. | Títulos por palavras, divisores, painel de ateliê e marcos da linha do tempo. |
| `/ritual-unboxing` | Cartões e embalagem pediam maior definição. | Superfícies, espaçamento, numeração e enquadramento. |
| `/atendimento` | FAQ e concierge com pouca diferenciação. | Abertura consistente, resumo aberto destacado e material do concierge. |
| `/conta` | Estados e painel de acesso pouco definidos. | Abertura compartilhada, indicação laranja na seleção e enquadramento do login. Fluxos existentes mantidos. |
| `/politicas` | Texto secundário pequeno e navegação pouco distinta. | Texto de 14 px, espaçamento, estado selecionado e entrada breve da seção. |
| Rodapé, menu, botões e diálogos | Feedback e acabamento inconsistentes. | Materiais, bordas, hover/foco e contraste de backdrop padronizados. |
| Loading, erro e 404 | Recuperação deve continuar imediata e previsível. | Fluxos preservados; recebem os estilos compartilhados dos botões. |

As três famílias de rotas dinâmicas também receberam um `Suspense` no nível da página, com o loading existente. Isso permite feedback enquanto `params` é resolvido e elimina o aviso `instant-shell-url-data` encontrado em desenvolvimento, sem desligar a validação do Next.js ou alterar a configuração.

## Princípios UI/UX aplicados

- Staging e hierarquia: produto e CTA continuam prioritários; luz e assinatura editorial orientam a leitura.
- Secondary Action e Follow Through: movimento restrito ao ornamento e à luz, com suavização curta.
- Slow In/Out e Snappy Timing: easing consistente e entradas breves, sem esperas artificiais nos controles.
- Overall Appeal: paleta, fontes, materiais e espaçamento coerentes entre páginas.
- Fitts e áreas de toque: alvos estáveis; sem magnetismo nos botões; foco visível preservado.
- Hick e agrupamento: filtros e etapas existentes continuam organizando a escolha; não foram acrescentadas opções decorativas.
- Jakob e frequência de uso: menu, busca, sacola e formulários mantêm padrões conhecidos e resposta direta.
- Feedback: seleção indicada por contraste e detalhe laranja, sem depender só de movimento.

## Validação

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | Aprovado, sem erros ou avisos. |
| `npx tsc --noEmit --incremental false` | Aprovado. |
| Build em `.next/visual-refinement` | Aprovado: compilação, TypeScript e 45 páginas geradas. Último build sem falha de cache. |
| `scripts/check-auth.mjs` com o build final | Aprovado: contas, login, origem, cookies, persistência, reservas e acervo em banco temporário. |
| `scripts/check-social.mjs` com o build final | Aprovado: PKCE, state, origem e identidade; sem login real nos provedores. |
| `scripts/check-nova.mjs` com o build final | Aprovado: respostas, proteção de entrada e estrutura do produto. |
| `scripts/check-oidc.mjs` | Aprovado: assinatura e validação dos tokens. |
| MCP | Teste de protocolo aprovado; acesso direto ao registry confirmado nesta conversa. |
| HTTP | 32 destinos de páginas/links internos retornaram 200 e conteúdo principal. |
| Responsividade | 13 páginas representativas × 3 larguras efetivas (391, 777 e 1.464 px): sem overflow horizontal e com um único h1. |
| Interações no navegador | Menu → Presentes; filtro infantil e limpeza; busca por boné; navegação ao produto; seleção de Costas; adição à sacola; Escape e retorno do foco ao botão; navegação para Entregas nas políticas. |
| Navegação após correção de Suspense | Coleção, departamento e produto conferidos em desenvolvimento, sem o aviso anterior. Produção conferida novamente sem erros/avisos capturados na aba de verificação. |

Registros: `.react-bits-backup/mission-2/responsive-qa.json` e capturas em `public/previews/refinement-desktop.jpg` e `public/previews/refinement-mobile.jpg`.

## Limites e ocorrências

- Não houve auditoria WCAG/axe completa, medição de Lighthouse, FPS ou Core Web Vitals em dispositivo físico. A opção de movimento reduzido foi tratada e revisada no código; a preferência real do sistema não foi alternada durante o teste.
- O navegador registrou erros de hidratação na aba usada durante a troca de builds. Não se reproduziram na aba limpa de produção nem na verificação final. Não foi usada supressão de avisos de hidratação.
- O primeiro build registrou uma falha de escrita do cache por falta temporária de espaço. Duas regressões falharam nessa fase e passaram ao repetir. O cache descartado era apenas o gerado por esta missão. O espaço se recuperou; build e regressões finais passaram. Nenhum arquivo pessoal ou build anterior foi removido.
- O Node emite um aviso preexistente de inferência ESM no teste OIDC, sem falha do teste.
- As imagens das peças continuam sendo estudos ilustrativos; a integração não substitui fotografia oficial de produto.

## Arquivos desta missão

Novos: `app/storefront.css`, `components/CampaignArtwork.tsx`, `components/EditorialHeading.tsx`, `components/ScrollReveal.tsx`, `components/ScrollReveal.css`, este relatório e as duas capturas.

Alterados: `app/layout.tsx`, `app/page.tsx`, `app/nossa-historia/page.tsx`, `app/colecoes/[slug]/page.tsx`, `app/departamento/[department]/page.tsx`, `app/produto/[slug]/page.tsx`, `components/Hero.tsx`, `components/PageIntro.tsx`, `components/SpotlightCard.tsx`, `README.md`, `docs/REACT-BITS.md`. O Next acrescentou os caminhos dos diretórios de build/dev ao `tsconfig.json`.

Backups das versões anteriores dos arquivos editados: `.react-bits-backup/mission-2/`. As alterações locais anteriores do projeto foram preservadas. Não houve commit, reinstalação ou mudança de credenciais.

## Referências

- [React Bits ScrollReveal](https://reactbits.dev/text-animations/scroll-reveal)
- [React Bits AnimatedContent](https://reactbits.dev/animations/animated-content)
- [React Bits SplitText](https://reactbits.dev/text-animations/split-text)
- Guias locais do Next.js: `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`, `11-css.md` e `02-guides/instant-navigation.md`.

Para conferir localmente, o build validado usa `NEXT_BUILD_DIR=.next/visual-refinement` e está servido na porta 3037. A sessão de desenvolvimento foi usada somente para diagnóstico.
