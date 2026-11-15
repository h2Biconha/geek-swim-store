# geek-swim-store

Loja Geek Swim com Next.js App Router, TypeScript, Tailwind CSS, ESLint e lucide-react.

## Desenvolvimento

Requer Node.js 22.13 ou superior (SQLite nativo) e npm instalado.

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

## Identidade e interface

- Paleta: marfim `#F7F5F0`, tinta `#111111`, pedra `#EDEAE2`, bordas `#D6D1C4` e laranja `#FF4D00`.
- Títulos em Space Grotesk e textos em Plus Jakarta Sans, servidos localmente por `next/font/local`, sem downloads durante o build.
- Layout editorial priorizado para desktops de 1280 a 1920 px, com conteúdo limitado a 1660 px em telas amplas.
- `BrandLogo` usa o vetor definitivo G-Infinity-S-D-pad, sem subtítulos. API: `variant="default" | "light" | "dark" | "monochrome-orange"`, `showText` e `size="sm" | "md" | "lg" | "xl"`. As variantes dark e monochrome-orange são de uma única cor. O favicon e os arquivos em `public/brand/` usam a mesma geometria.
- As 16 peças em `data/products.ts` usam ilustrações conceituais SVG locais em `CatalogVisual` e `ProductVisual`, sem imagens externas.
- Navegação real com menu em dois níveis, busca instantânea, breadcrumbs e páginas independentes. Home de campanha com quatro portais e quatro ícones.
- Sacola, tamanhos, CEP, wishlist e chamados persistem no navegador. Conta, perfil, endereços e reservas são salvos no SQLite do servidor. Cadastro/login é obrigatório antes da primeira reserva, com validação também na API.
- Reserva assistida em três etapas; dados só são encaminhados pelo WhatsApp após ação do cliente. Solicitações preparadas ficam no histórico da conta, sem simular confirmação ou produção.
- Consulta real de endereço por ViaCEP. Prazos Expresso/Padrão são simulações de trânsito, não uma cotação de transportadora.
- A galeria oferece cinco estudos visuais por peça. Fotos oficiais e tabelas específicas ainda devem ser incorporadas. A linha Infantil está em desenvolvimento.
- O catálogo permite preços e fotos pelo painel administrativo, mantendo preço sob consulta quando não informado. O catálogo inicial tem 10 peças em `collectionType="drop"` (Verão & Natal Brasil) e 6 em `collectionType="permanent"` (Essenciais), com vitrines e filtros independentes. Os acabamentos estão em `finish`; peças de inverno ficam no comentário `futureDropsCatalog`. Cores, composição, medidas e disponibilidade são confirmadas no atendimento. Os tamanhos são opções iniciais para revisão antes do lançamento.

Antes de lançar, substitua `BRAND_WHATSAPP` em `data/products.ts` pelo número comercial. O valor atual é o placeholder `5511999999999`. A reserva abre o WhatsApp com nome, tamanho, linha, referência e quantidade; o envio é confirmado pelo cliente.

Se o OneDrive bloquear `.next`, use uma saída isolada no PowerShell:

```powershell
$env:NEXT_BUILD_DIR = ".next/verified-genesis"
npm run build
npm run start -- --port 3001
```

## Telemetria e integração futura

`lib/analytics.ts` centraliza `trackEvent` (alias `track`). Os logs JSON ficam em `geek_swim_telemetry_log`, limitados aos últimos 1000 eventos. O esquema inclui timestamp, sessionId, userId local, path, referrer sem query e metadata. CPF, dados cadastrais e conteúdo de dedicatórias não são enviados à telemetria.

`Ctrl + Shift + D` abre o monitor dos eventos da sessão. Para habilitar o POST assíncrono ao CRM, configure `NEXT_PUBLIC_ANALYTICS_WEBHOOK_URL` e faça um novo build. O receptor precisa aceitar CORS da origem da loja. Nenhum webhook vem configurado por padrão.

A conta valida CPF e consulta endereços via ViaCEP. O cadastro permanente usa e-mail/senha, hash scrypt com salt aleatório e sessões opacas em cookie HTTP-only (30 dias), revogadas ao sair. Dados pessoais não são guardados na telemetria. Não há envio de e-mail, recuperação automática de senha, cotação real de frete ou atualização automática do status de pedidos.

## Contas permanentes e hospedagem

O banco privado padrão é `.store/geek-swim.sqlite`, fora de `public` e ignorado pelo Git. Configure `GEEK_SWIM_DATABASE_PATH` com um caminho absoluto em volume persistente na hospedagem. A conta sobrevive a logout e reinício do servidor; um novo login recupera perfil, endereços e histórico de reservas. Em hospedagem com disco efêmero, conecte um banco persistente antes de lançar. Faça backups do banco e mantenha acesso restrito ao diretório.

`GEEK_SWIM_SITE_ORIGIN` define a origem autorizada para mutações (por exemplo, `https://geekswim.com.br`). O cookie usa Secure automaticamente quando a URL da requisição é HTTPS; atrás de proxy HTTPS, configure `GEEK_SWIM_SECURE_COOKIE=true`. O runtime precisa de Node.js 22.13+; a validação local usa Node 24.

Não é possível criar reservas pela API sem sessão válida. A Home e o catálogo continuam públicos. No primeiro checkout, o cliente é encaminhado para `/conta?continuar=reserva`; a sacola preservada é reaberta após cadastro/login. Sair encerra a sessão, sem apagar a conta.

Verificação de autenticação: após o build, execute `node scripts/check-auth.mjs`. O script usa banco temporário e dados fictícios, testa bloqueio sem conta, cadastro, sessão, logout, isolamento e recuperação após reinício; não envia mensagens.

## Nova — assistente restrita à loja

A Nova substitui o antigo widget de concierge. A rota `POST /api/assistant` aceita uma pergunta curta e um identificador opcional de produto. A conexão OpenAI usa a Responses API, sem ferramentas e com `store: false`. O modelo só pode escolher um tópico e um produto em um JSON de enumerações; a resposta final é montada no servidor com conteúdo aprovado do site. Texto livre do modelo nunca é repassado ao cliente. Ela não executa comandos, altera contas ou consulta pedidos privados.

Para ativar a classificação por IA, copie `.env.example` para `.env.local`, configure `OPENAI_API_KEY` no servidor e reinicie a aplicação. `OPENAI_MODEL` é opcional (padrão: `gpt-4o-mini`). Não coloque a chave em código, no navegador ou em variáveis `NEXT_PUBLIC_`. A conta ChatGPT não é conectada automaticamente ao site; a integração usa credenciais da plataforma API.

Sem chave, ou quando a API não estiver disponível, a Nova continua respondendo com a base local de perguntas da loja. Essa modalidade não chama um modelo de IA. Não houve teste de inferência real sem uma chave configurada. As mensagens ficam somente na conversa em memória; a telemetria registra apenas a existência da interação e o tamanho da pergunta.

O painel de compra foi reduzido a título, tamanho, ação de sacola e opções curtas. Malha, estampa, acabamento, ritual e entrega ficam em `ProductInformation`, abaixo do produto e antes das recomendações, recolhidos por padrão.

## Menus simplificados

A navegação lateral é uma lista única: seis destinos de compra, dois links da marca e três links de apoio. Não há links duplicados nem bloco Acesso direto. O painel da peça mostra somente nome, valor sob consulta, tamanho, ação de sacola e consulta de frete. Dedicatórias continuam na sacola; favoritos ficam no ícone da galeria. Coleção, material/acabamento e ideia da peça ficam em três acordeões separados abaixo da galeria, antes das recomendações.

## Produtos, políticas e rodapé

Os tamanhos são exibidos como botões sempre visíveis, sem seletor fechado. O tamanho selecionado recebe destaque; o botão de sacola só é habilitado após selecionar uma opção válida. O menu Políticas aparece abaixo do produto e aponta para `/politicas`, com as áreas Reservas, Entregas, Trocas e Privacidade. Os textos descrevem a operação atual e não inventam condições comerciais ainda não definidas pela marca.

O componente `Footer` é compartilhado no layout raiz, com navegação em Explore, GEEK SWIM e Políticas, além do kit de apresentação. O rodapé não inclui mais a assinatura tipográfica gigante.

## Reconstrução responsiva

A apresentação atual usa `app/responsive.css`, carregado depois dos estilos de componentes. A Home foi reconstruída com texto e arte em colunas independentes. O catálogo usa quatro, três ou duas colunas conforme o espaço, sem reduzir o texto principal para caber. Menu, busca, tamanhos, sacola, formulários e rodapé têm controles adequados ao toque. O rodapé vira acordeões no celular. Pop-ups automáticos de marketing e lembretes sobrepostos foram retirados do layout.

Referências consultadas: [Nike / catálogo](https://www.nike.com/w/clothing-6ymx6), [Apple Store](https://www.apple.com/store) e [UNIQLO / departamentos](https://www.uniqlo.com/us/en/). Foram usados como referência de organização e hierarquia, sem reutilizar marca, código ou imagens.

QA no navegador: 130 combinações de 13 rotas e configurações de viewport, com larguras úteis observadas de 319 a 2086 px, sem overflow horizontal. Menu, busca, seleção M, inclusão/remoção na sacola e acordeão de políticas foram conferidos. A sacola de uma peça exibe a ação de continuar sem rolar no celular testado. A simulação teve limite de largura imposto pelo navegador; regras de escala a partir de 2560 px estão no CSS, mas TV física e controle remoto não foram validados. Os resultados estão em `public/previews/responsive-checks.json`.

As pendências comerciais continuam descritas em `STATUS-DO-SITE.md`. Responsividade não substitui fotos oficiais, informações de estoque, condições comerciais ou credenciais de integração.

## Cadastro em etapas e Meu Acervo

O cadastro divide os mesmos dados necessários em três etapas (Você, Endereço, Acesso), sem salvar senhas ou rascunhos pessoais no armazenamento do navegador. Há erros associados aos campos, foco no primeiro erro, preservação ao voltar, senha visível/oculta, resumo editável e tela de boas-vindas. A consulta de CEP preenche o endereço, permite preenchimento manual e cancela resultados antigos quando o CEP muda. O endereço de presentes é opcional e pode ser incluído depois em Meus Dados. Após cadastro iniciado na sacola, a tela de sucesso oferece Continuar minha reserva.

Meu Acervo é um álbum privado de posse declarada pelo cliente. As 10 exclusivas do Drop 01 aparecem como peças colecionadas ou a completar; as 6 Essenciais ficam separadas. Marcar/remover atualiza o perfil no servidor por `PATCH /api/account/collection`, com sessão e verificação de origem. Alterar dados cadastrais preserva as marcações. Reservas não atribuem posse automaticamente e o álbum não é comprovante de compra. Não há data de encerramento inventada: a marca ainda precisa publicar o período comercial de cada edição.

O teste `scripts/check-auth.mjs` também verifica acervo persistente após logout/reinício, isolamento entre clientes, rejeição de IDs inválidos, deduplicação e preservação na edição do perfil. A conta usada na conferência visual é fictícia, em banco de QA separado.

## Entrar e criar conta com Google e Apple

Os dois provedores usam Authorization Code no servidor e validação criptográfica de ID tokens com `jose`. Google usa PKCE S256. Transações têm state e nonce aleatórios, ligação ao navegador e uso único (10 minutos). Tokens de acesso/refresh dos provedores não são mantidos. A identidade fica ligada ao ID permanente do cliente, preservando acervo e reservas.

No primeiro acesso social, a loja pede os dados comerciais que faltam: nome completo, WhatsApp, CPF e endereço. O e-mail confirmado pelo provedor é imposto pelo servidor, e não há criação de senha local. Contas já existentes não são fundidas por e-mail: o cliente entra primeiro pelo acesso existente e conecta Google/Apple em Meus Dados / Contas conectadas. A autorização de conexão é ligada à sessão que a iniciou, inclusive no callback POST da Apple, e é rejeitada se essa sessão tiver sido encerrada.

### Ativar Google

1. No [Google Cloud](https://developers.google.com/identity/openid-connect/openid-connect), crie um cliente OAuth do tipo aplicação Web e configure a tela de consentimento.
2. Defina `AUTH_BASE_URL` com a origem exata da loja, por exemplo `https://sua-loja.com.br`.
3. Cadastre o retorno exato `https://sua-loja.com.br/api/auth/oauth/google/callback` (Google também permite origem localhost de desenvolvimento cadastrada).
4. Configure `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` somente no ambiente do servidor.

### Ativar Apple

1. Configure Sign in with Apple no [Apple Developer](https://developer.apple.com/documentation/signinwithapple/configuring-your-environment-for-sign-in-with-apple), com App ID, Services ID, domínio e Return URL.
2. Cadastre `https://sua-loja.com.br/api/auth/oauth/apple/callback`. Apple exige HTTPS e domínio; não permite localhost ou endereço IP para este retorno.
3. Configure `APPLE_CLIENT_ID` (Services ID), `APPLE_TEAM_ID`, `APPLE_KEY_ID` e `APPLE_PRIVATE_KEY` (chave .p8) no servidor. A chave aceita quebras reais de linha ou `\n`.
4. Use a mesma origem exata em `AUTH_BASE_URL`; atrás de proxy HTTPS, mantenha o Host público e configure `GEEK_SWIM_SECURE_COOKIE=true`.

Reinicie o servidor após configurar. Não use valores fictícios para habilitar botões em produção e não exponha segredos em variáveis `NEXT_PUBLIC_`. Sem credenciais, os botões ficam visíveis e indisponíveis, com alternativa de e-mail. A conta social só é criada depois de confirmar a identidade e completar o cadastro. Falhas e cancelamentos retornam à conta sem expor códigos ou tokens.

Verificações: `node scripts/check-oidc.mjs` testa assinatura, emissor, audiência, authorized party, expiração e nonce com chaves locais. `SOCIAL_TEST_BUILD_DIR` escolhe o build para `node scripts/check-social.mjs`, que usa banco e resultados de identidade fictícios, sem chamar provedores reais. O script cobre PKCE, state/browser, uso único, origem, e-mail imposto pelo servidor, conta sem senha e rejeição de fusão por e-mail. Login real Google/Apple depende de credenciais válidas e não foi validado nesta configuração.

## React Bits

Registry e MCP configurados; FadeContent e SpotlightCard integrados. Consulte [docs/REACT-BITS.md](docs/REACT-BITS.md) para componentes, auditoria UX, testes, backups e ativação no Codex.

O refinamento visual da Missão 2, a auditoria por página e a validação estão em [docs/REFINAMENTO-VISUAL.md](docs/REFINAMENTO-VISUAL.md).

## Administração

Painel em `/admin`, sem link na navegação pública, com autenticação própria no servidor, produtos, preços, estoque e fotos. Consulte [o guia de administração](docs/ADMINISTRACAO.md) para acesso, persistência e validação. A dedicatória para presentes foi removida.

## Segurança

Consulte [a revisão de segurança](docs/SEGURANCA.md) para proteções implementadas, testes e requisitos de hospedagem. Nenhuma aplicação é invulnerável.

Atualização: kit de apresentação, benefícios de embalagem e seção de unboxing removidos do site, catálogo e mensagens.

## Senhas, pedidos, estoque e métricas

Cliente: Minha conta → Segurança. Administrador: Trocar senha no topo do painel. Relatório em Produtos mais acessados, com períodos de 7/30/90 dias. Pedidos têm estados reais, cancelamento e reserva de estoque configurado por 30 minutos. Backups locais diários às 03h no Windows desta instalação. Veja [o guia operacional](docs/MELHORIAS-OPERACIONAIS.md) para detalhes, limites e testes.
