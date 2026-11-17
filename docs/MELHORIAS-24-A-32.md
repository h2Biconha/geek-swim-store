# Correções da vistoria: itens 24 a 32

Implementação no projeto local em 16/11/2026. Este documento não comprova uma publicação na Netlify.

| Item | Correção |
| --- | --- |
| 24 — Stripe | Documento separa implementação, configuração, homologação e liberação comercial. Remove a instrução contraditória de recriar credenciais já registradas. Nenhuma cobrança real foi feita. |
| 25 — Ambiente | `.env.example` reúne variáveis de banco, armazenamento, pagamentos, frete, recuperação, outbox e analytics. `instrumentation.ts` valida os modos e suas dependências antes de aceitar requisições. Mensagens mostram somente nomes das variáveis. |
| 26 — CI | GitHub Actions executa instalação reproduzível, lint, configuração, build, testes de servidor, TypeScript e Chromium desktop/celular. Relatórios de falha ficam como artefatos por sete dias. A Netlify executará `verify:deploy`, com lint, suíte, TypeScript e build antes de publicar. |
| 27 — Navegador | Playwright percorre busca, escolha de tamanho, sacola, checkout, senha incorreta, login correto, pedido salvo e redirecionamento ao pagamento. Verifica também sitemap, robots, canonical e JSON-LD em desktop e celular. |
| 28 — SEO | Sitemap usa apenas catálogo público e rotas institucionais. Robots restringe áreas privadas. Canonical cobre home, produtos, coleções, departamentos e páginas institucionais. Produtos têm JSON-LD com preço quando cadastrado; estoque desconhecido não vira disponibilidade fictícia. |
| 29 — CSS | Quatro folhas históricas compartilhadas foram consolidadas em `app/storefront.css`, preservando a ordem da cascata. Estilos de conta e Pix foram associados aos componentes que os usam. Pix também é necessário na sacola; não é exclusivo da rota `/pix`. Estilos gerais e responsivos continuam compartilhados. |
| 30 — Legibilidade | Contas, banco, pagamentos Stripe e painel principal foram formatados para revisão. Configuração, SEO e relay de analytics têm módulos próprios. As regras comerciais e transações existentes foram preservadas. |
| 31 — Catálogo | O catálogo renderizado no servidor não é consultado novamente ao montar a página. Revalidação ocorre após um minuto, em página visível, no retorno à aba quando vencido ou por evento explícito após edição. Falhas mantêm a última versão disponível. Preços e estoque continuam conferidos no servidor ao salvar pedido. |
| 32 — Analytics | Navegador envia somente para `/api/analytics/events`. Destino HTTPS fica na variável privada `ANALYTICS_WEBHOOK_URL`. O relay limita corpo e frequência, valida origem, respeita opt-out/DNT/GPC e remove campos fora da lista permitida. Não transmite identidade ou identificador de sessão. CSP permanece restrita. |

## Executar verificações

Use Node 24 e `npm ci`.

```sh
npm run lint
npm test
npx tsc --noEmit
npx playwright install chromium
npm run test:e2e
```

Na CI Linux, a instalação do Chromium usa `--with-deps`. `npm test` cria build e bancos temporários. O navegador usa outro catálogo temporário com preço e estoque de teste e frete gratuito. O redirecionamento Stripe usa uma resposta simulada; o pedido e o total são conferidos na API local real. O servidor usa build de produção isolado. Não usa dados da loja, não cobra e não envia mensagens. Relatório HTML em `playwright-report/index.html`.

## Resultado da validação local

- Lint e TypeScript sem erros.
- Build de produção e 14 grupos de testes aprovados.
- Quatro cenários Playwright aprovados em desktop e celular.
- O relay foi testado com destino simulado; nenhum evento foi enviado a serviço real.

## Configuração e publicação

Sem destino configurado, analytics externo fica desligado e a rota retorna 204. Nenhum serviço foi contratado. A antiga variável pública `NEXT_PUBLIC_ANALYTICS_WEBHOOK_URL` não é mais utilizada; se existir na hospedagem, pode ser removida. O novo endereço deve ser configurado pelo responsável apenas quando houver um destino aprovado.

Integrações opcionais podem permanecer vazias. Ao ativar uma delas, suas variáveis dependentes passam a ser exigidas. A validação confere estrutura e presença; não substitui autenticação real, migração de banco ou homologação de pagamentos.

O workspace também contém as mudanças anteriores dos itens 13–23. A migração `infra/supabase/002-operations.sql` precisa estar aplicada e validada antes de publicar esse conjunto. O frete já publicado na Netlify permanece em operação. O workflow só rodará no GitHub depois de enviado ao repositório; proteção de branch e exigência de aprovação são configurações externas, não alteradas aqui.
