# React Bits na GEEK SWIM

Implementação e verificação: 13/11/2026.

Atualização de 14/11/2026: a Missão 2 foi implementada em [REFINAMENTO-VISUAL.md](REFINAMENTO-VISUAL.md), com ScrollReveal e refinamentos compartilhados. O MCP agora está disponível e foi consultado diretamente nesta conversa. As instruções de reinício abaixo descrevem o estado histórico da primeira instalação.

Evolução posterior: [EFEITOS-E-ZOOM.md](EFEITOS-E-ZOOM.md) registra AnimatedContent oficial, zoom nos cards/hero e visualizador de produto com ampliação, arraste e teclado.

## Ambiente e preservação

Windows / PowerShell, Node 24.22.3 e npm 11.19.1. Projeto Next.js 16.4.6 com App Router, React/React DOM 19.3.0, TypeScript 5, Tailwind CSS 4.3.3 e Lucide. O Node satisfaz o requisito `>=22.13.0`. Tailwind já estava configurado pelo loader Turbopack. Não havia `components.json`, Motion, GSAP ou servidor MCP shadcn. As instruções locais do Next.js sobre Server/Client Components e CSS foram consultadas.

O repositório já continha alterações locais extensas. Elas foram mantidas, sem reset, remoção de funcionalidades ou commit. O CSS, fontes locais, paleta, autenticação, reservas, catálogo e Nova foram preservados. Nenhuma credencial foi modificada.

## Instalação e catálogo

O React Bits distribui código-fonte de componentes; não exige instalar um pacote monolítico chamado `react-bits`.

Instalados: `gsap@3.15.1`, `clsx@2.1.1`, `tailwind-merge@3.7.0` e `shadcn@4.23.0` como ferramenta de desenvolvimento. O helper `lib/utils.ts` fornece `cn` para futuras instalações. A versão da CLI usada pelo MCP está fixada em 4.23.0; o lockfile registra a instalação do projeto.

`components.json` foi criado manualmente, seguindo o schema shadcn, para preservar o design existente. Não foi necessário executar `init` e introduzir um tema/reset novo. RSC e TSX habilitados, Tailwind v4 sem arquivo de configuração legado, CSS apontando para `app/globals.css`, aliases compatíveis com `@/*`.

```json
"registries": {
  "@react-bits": "https://reactbits.dev/r/{name}.json"
}
```

Instalação real executada:

```powershell
npx shadcn add @react-bits/FadeContent-TS-CSS @react-bits/SpotlightCard-TS-CSS --yes
```

O endpoint retornou um catálogo com 1.274 itens/variantes, não 1.274 componentes únicos. A variante TypeScript + CSS foi escolhida para acompanhar os estilos existentes.

| Grupo | Avaliação | Decisão |
| --- | --- | --- |
| Text Animations | BlurText oferece animação por palavras/letras, mas adicionaria Motion e complexidade à leitura inicial. | Consultado, não instalado. Títulos principais permanecem estáticos. |
| Animations | FadeContent usa GSAP/ScrollTrigger, admite reprodução única e limpeza do contexto. A versão original ocultava o HTML antes da hidratação. | Instalado e adaptado para conteúdo visível no servidor e mudanças de preferência de movimento. |
| Components | SpotlightCard não exige dependências; cor, intensidade, raio e brilho são configuráveis. Suporta realce de foco nos links internos. | Instalado apenas nos dois cards editoriais da home, com cor laranja discreta e sem movimento ambiente. |
| Backgrounds | Aurora exige renderização contínua e acrescenta estímulo à composição. A versão consultada não declara dependências externas. | Consultado, não instalado. A arte atual permanece. |

Os componentes não receberam uma certificação geral de acessibilidade: os usos específicos foram adaptados e inspecionados. Elementos decorativos ficam com `aria-hidden`, o conteúdo mantém headings e links nativos.

## Integração efetiva

| Página | Uso |
| --- | --- |
| `/` | FadeContent envolve os editoriais; SpotlightCard realça os cards de ritual e história. |
| `/nossa-historia` | FadeContent envolve o painel de compromisso de ateliê. |
| `/ritual-unboxing` | FadeContent envolve a seção de dedicatória/presente. |

`EditorialReveal` centraliza a configuração: 320 ms, reprodução única, opacidade inicial 0,65 e sem blur, deslocamento, scrub ou loop. O conteúdo continua disponível antes da hidratação e sem JavaScript; a opacidade nunca começa em zero neste uso. As seções não afetam a posição das páginas nem o hero/LCP por uma animação de entrada.

`useMotionEnabled` usa `useSyncExternalStore` com snapshot estático no servidor e assina mudanças de `prefers-reduced-motion`. Ao ativar redução, a limpeza do contexto GSAP restaura os estilos; os efeitos do Spotlight são desmontados e ficam ocultos também por CSS. Em dispositivos sem hover/ponteiro preciso, não são registrados os efeitos de ponteiro. Não foi instalado WebGL, Motion ou outra engine de animação.

As duas atribuições a refs durante render encontradas no código oficial foram transferidas para efeitos, preservando as regras de React/ESLint. Não foram desativadas regras de lint. Para atualizar componentes, revise o diff antes de sobrescrever estas adaptações locais.

## Auditoria por área

Home: preservar hero e CTA imediatos; reservar efeitos para a narrativa abaixo do catálogo. Coleções e departamentos: filtros, contagens e produtos devem continuar respondendo imediatamente. Guia de Presentes: manter escolha por perfil, estado vazio infantil e limpeza de filtros. Produto: manter galeria, tamanho, frete, acordeões e sacola sem novos efeitos decorativos. Conta: manter formulários, feedback, autenticação e álbum. Atendimento: preservar FAQ e Nova. Políticas: manter navegação por seção e leitura estável. História e Ritual: permitir entradas editoriais discretas. Loading, erro e 404: manter feedback e caminhos de recuperação existentes.

Componentes compartilhados conservam navegação convencional, skip link, diálogos nativos, restauração de foco, Escape, indicadores de seleção, tamanhos de toque e estados de erro. Estes recursos já existiam; não são apresentados como adições desta integração.

## Os 20 princípios

“Novo” indica aplicação nesta integração; “preservado” indica comportamento preexistente considerado na decisão; “dispensado” indica que não foi acrescentado.

| # | Princípio | Aplicação e decisão |
| --- | --- | --- |
| 1 | Squash & Stretch | Dispensado em textos e produtos: deformar peças prejudica a percepção do caimento. |
| 2 | Anticipation Wind-up | Dispensado nas ações: busca e compra não aguardam preparação visual. |
| 3 | Staging the Focus | Novo: realce localizado nos cards editoriais, preservando a prioridade do hero e da compra. |
| 4 | Pose to Pose | Novo: estados inicial/final explícitos da revelação, com retorno estático na redução de movimento. |
| 5 | Follow Through | Novo: suavização curta do Spotlight; sem movimento ambiente ou pulsos exagerados. |
| 6 | Slow In & Slow Out | Novo: easing do FadeContent e suavização do realce; transições existentes mantidas. |
| 7 | Moving in Arcs | Dispensado: sem trajetórias de objetos que disputem atenção com as peças. |
| 8 | Secondary Action | Novo: iluminação acompanha ponteiro/foco como apoio à narrativa. |
| 9 | Snappy Timing | Novo: entrada editorial de 320 ms, uma vez; controles existentes mantêm resposta imediata. |
| 10 | Exaggerated Feedback | Dispensado nesta integração; estados de seleção, erro e sacola continuam claros. |
| 11 | Solid Drawing in 3D | Preservado nas ilustrações e galeria; não foi acrescentado tilt à leitura/compra. |
| 12 | Overall Appeal | Novo: efeitos em laranja, superfícies e raios alinhados à identidade existente. |
| 13 | Fitts's Law | Preservado: CTAs, filtros e ações principais sem deslocamento por animações. |
| 14 | Bigger Hit Areas | Preservado: controles e links nativos com as áreas de toque existentes. |
| 15 | Hick's Law | Preservado: catálogo por categoria/perfil; não foram adicionadas escolhas decorativas. |
| 16 | Miller's Law | Preservado: blocos editoriais, etapas da reserva e grupos de navegação. Não é um limite rígido de sete itens. |
| 17 | Doherty Threshold | Novo: efeitos opcionais não bloqueiam eventos ou a disponibilização inicial do conteúdo. Não foi alegada uma latência medida abaixo de 400 ms. |
| 18 | Postel's Law | Preservado: entradas existentes, mensagens e validação do servidor; não foram afrouxadas validações de segurança. |
| 19 | Jakob's Law | Preservado: busca, menu, sacola, breadcrumbs, formulários e acordeões convencionais. |
| 20 | Frequency of Use | Preservado: compra, busca e conta permanecem diretas; efeitos ficam na narrativa ocasional. |

## MCP: configuração e comprovação

Configuração global: `C:/Users/henri/.codex/config.toml`. O servidor `node_repl` e os plugins existentes foram mantidos. Backup criado antes da edição: `C:/Users/henri/.codex/config.toml.react-bits-20261113-182918.bak`. Esse backup pode conter configurações privadas e não foi copiado ao repositório.

```toml
[mcp_servers.shadcn]
command = "npx.cmd"
args = ["--yes", "shadcn@4.23.0", "mcp", "--cwd", "C:/Users/henri/OneDrive/Documentos/GeekSwim"]
cwd = "C:/Users/henri/OneDrive/Documentos/GeekSwim"
startup_timeout_sec = 60
tool_timeout_sec = 60
```

O `cwd` explícito garante que o servidor use o registry desta loja, inclusive quando iniciado pelo desktop. `codex mcp get shadcn` confirmou registro habilitado, transporte stdio, comando e diretório corretos.

`npm run check:react-bits:mcp` iniciou a mesma CLI em Windows, enviou `initialize`, recebeu `serverInfo`, enviou `notifications/initialized` e executou `tools/list` (sete ferramentas). Foram realizadas e aprovadas chamadas reais:

- `get_project_registries`: reconheceu `@react-bits`.
- `search_items_in_registries`: encontrou FadeContent, incluindo a variante instalada.
- `view_items_in_registries`: consultou SpotlightCard.
- `get_add_command_for_items`: devolveu o comando shadcn para o componente.

Resultado completo local: `.react-bits-backup/mcp-verification.json`. A instalação efetiva dos componentes foi feita pela CLI oficial. A ferramenta MCP fornece o comando de instalação; o agente o executa pelo terminal.

**Estado preciso:** servidor configurado e comunicação comprovada em processo de teste independente. Esta conversa já estava aberta e não recebeu ferramentas novas dinamicamente. Reinicie completamente o aplicativo Codex/ChatGPT para carregar o servidor nesta interface. Depois, em Configurações → MCP, confira `shadcn`; abra uma nova conversa neste projeto e peça “Pesquise FadeContent no registry @react-bits”. Esta é a única ação manual necessária à ativação no aplicativo atual, conforme a documentação shadcn.

Para repetir a verificação:

```powershell
npm run check:react-bits:mcp
npx shadcn search @react-bits -q SpotlightCard
```

## Validação realizada

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | Aprovado, zero erros/avisos após adaptação das refs. |
| `npx tsc --noEmit` | Aprovado também como verificação independente do build. |
| `$env:NEXT_BUILD_DIR='.next/react-bits-verified'; npm run build` | Aprovado: compilação, TypeScript, 45 páginas geradas. |
| `node scripts/check-oidc.mjs` | Aprovado: assinatura, emissor, audiência, expiração, nonce e e-mail. |
| `AUTH_TEST_BUILD_DIR=.next/react-bits-verified`, `node scripts/check-auth.mjs` | Aprovado: cadastro, login/logout, cookies, origem, isolamento e persistência de perfil/reservas/acervo. |
| `SOCIAL_TEST_BUILD_DIR=.next/react-bits-verified`, `node scripts/check-social.mjs` | Aprovado: transações, PKCE, origem e identidade social; sem login real em Google/Apple. |
| `NOVA_TEST_BUILD_DIR=.next/react-bits-verified`, `node scripts/check-nova.mjs` | Aprovado: base de conhecimento, entradas/origem e organização da página do produto. |
| `node scripts/check-react-bits-mcp.mjs` | Aprovado: handshake e quatro operações reais de registry. |
| Navegador no build de produção | Menu aberto/fechado; busca por “boné”; navegação ao Boné Snap; adição à sacola confirmada; navegação História/Ritual/Presentes; filtro infantil e retorno de 0 para 16 peças ao limpar. |
| Responsividade da home | Larguras efetivas medidas pelo DOM: 391, 777 e 1.464 px, sem overflow horizontal. Os novos cards passam de coluna única para duas colunas no desktop. |
| Console do navegador | Sem erros/avisos capturados nas consultas realizadas. |
| Páginas e links internos | 32 destinos do HTML gerado verificados via HTTP: todos retornaram 200 e conteúdo principal. |
| Acessibilidade e movimento | Semântica/foco inspecionados e CSS/limpeza de efeitos revisados; a preferência reduzida foi tratada no código. Não houve auditoria axe/WCAG completa nem troca real da preferência do sistema no navegador. |
| Desempenho | Sem blur/loop/WebGL nos usos integrados; não houve medição Lighthouse, FPS ou Core Web Vitals em dispositivo físico. |

A primeira tentativa de build no sandbox não progrediu; foi interrompida, e o build fora dessa restrição concluiu em diretório isolado. O Next adicionou os caminhos gerados ao `tsconfig.json`, comportamento documentado do framework. Um aviso do Node sobre inferência ESM apareceu no teste OIDC, sem falha de teste.

## Arquivos desta entrega

- Configuração: `.gitignore`, `package.json`, `package-lock.json`, `components.json`, `tsconfig.json` (includes gerados pelo Next).
- Código: `components/FadeContent.tsx`, `components/SpotlightCard.tsx`, `components/SpotlightCard.css`, `components/EditorialReveal.tsx`, `lib/use-motion-preference.ts`, `lib/utils.ts`.
- Páginas/estilos: `app/page.tsx`, `app/nossa-historia/page.tsx`, `app/ritual-unboxing/page.tsx`, `app/interactions.css`.
- Verificação/documentação: `scripts/check-react-bits-mcp.mjs`, `docs/REACT-BITS.md`, `docs/REACT-BITS-LICENSE.md`, `README.md`, `public/previews/react-bits-desktop.jpg` (registro visual local).
- Fora do projeto: `C:/Users/henri/.codex/config.toml` e seu backup.

Backups locais do package/lockfile, CSS e componentes consultados ficam em `.react-bits-backup/`, ignorado pelo Git. Os arquivos oficiais recebidos do registry também ficam nesse diretório para comparar as adaptações.

## Fontes oficiais

- [Instalação React Bits](https://reactbits.dev/get-started/installation)
- [FadeContent](https://reactbits.dev/animations/fade-content)
- [SpotlightCard](https://reactbits.dev/components/spotlight-card)
- [BlurText](https://reactbits.dev/text-animations/blur-text)
- [Aurora](https://reactbits.dev/backgrounds/aurora)
- [shadcn MCP e configuração Codex](https://ui.shadcn.com/docs/mcp)
- [OpenAI Docs: MCP](https://developers.openai.com/codex/mcp)
- [Repositório e licença oficial](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)

A licença oficial foi preservada em `docs/REACT-BITS-LICENSE.md`. Os componentes instalados mantêm sua procedência; alterações locais estão identificadas no início dos arquivos.
