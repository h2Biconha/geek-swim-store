# GEEK SWIM

Loja em Next.js 16.4.6 / React 19.3, com catálogo e contas em SQLite. Drop 01: SOLAR MODE.

## Executar

Node 24, conforme `package.json` e a configuração da hospedagem. Instale com `npm ci` e execute `npm run dev`.
O site local abre em http://localhost:3000. Copie `.env.example` para configurar a operação; nunca publique `.env.local` nem `.store`.

## Validar

```powershell
npm run lint
$env:NEXT_BUILD_DIR = '.next/review'
npm run build
npm test
npm run start
# Em outro terminal, com o servidor ativo:
npm run test:site
```

`npm test` compila um build isolado e reúne configuração, analytics, sacola, medidas, OIDC, contas, fluxo social, Pix, painel, Nova, Stripe, operações e frete. Os testes de servidor usam bancos temporários e não fazem pagamentos ou login real em provedores. Para iniciar a loja, `NEXT_BUILD_DIR` deve ser o mesmo do build de produção. A suíte geral usa um build próprio e o remove ao terminar. `test:site` é uma checagem HTTP do servidor ativo; para outra porta, configure `SITE_TEST_ORIGIN`.

Para verificar o navegador: `npx playwright install chromium` e `npm run test:e2e`. São quatro cenários em desktop/celular, com dados temporários e sem cobrança. A CI e o comando de publicação da Netlify estão descritos em [Correções 24–32](docs/MELHORIAS-24-A-32.md).

## Organização

| Pasta | Uso |
| --- | --- |
| `app/` | Rotas públicas, APIs, painel e estilos |
| `components/` | Interface; administração em `components/admin/` |
| `context/` | Sessão, catálogo e sacola no navegador |
| `data/` | Tipos, catálogo inicial, coleções e políticas |
| `lib/` | Lógica compartilhada; acesso privado em `lib/server/` |
| `scripts/` | Testes, provisionamento e backup |
| `public/` | Somente arquivos destinados ao acesso público |
| `docs/` | Documentação atual e técnica; versões anteriores em `docs/historico/` |
| `produtos/` | Biblioteca criativa e fichas de produto |
| `output/` | Artes exportadas, prévias e relatórios de trabalho |
| `.store/` | Bancos, imagens enviadas, configuração privada e backups; fora do Git |
| `.next/` | Builds e cache regeneráveis; fora do Git |

Os scripts de alterações pontuais já executadas foram arquivados em `output/produto-summer-break/historico/scripts/`. Não são comandos de manutenção: alguns recriam cadastros ou enviam imagens; não devem ser executados novamente sem revisão.

A biblioteca e os arquivos de produção não entram no rastreamento de arquivos do build. Arquivos em `output` não são baixados pelo navegador: os bytes do site dependem dos assets efetivamente referenciados.

## Operação

- Preço, estoque, publicação e imagens são geridos pelo painel `/admin`.
- Summer Break: R$ 149,90; P, M, G e GG; quatro imagens de apresentação (duas bases e duas com modelo/IA).
- Preços são revalidados no servidor; o Pix precisa de configuração privada. A confirmação é manual pela equipe.
- `npm run backup` salva bancos e imagens em `.store/backups`; `npm run backup:check -- CAMINHO` verifica integridade.
- As pendências comerciais e de hospedagem estão em [STATUS-DO-SITE.md](STATUS-DO-SITE.md).
- Melhorias locais de operação, recuperação e backup cloud: [itens 13 a 23](docs/MELHORIAS-13-A-23.md). Aplicar a migração adicional antes de publicar esse código.
- Frete padrão por estado, baseado em 37 cotações Hotprint, sem credenciais CWS: [tabela e operação](docs/FRETE-FIXO-HOTPRINT.md). Integração direta opcional: [Correios](docs/FRETE-CORREIOS.md).
- A revisão mais recente está em [docs/REVISAO-SITE.md](docs/REVISAO-SITE.md).

As orientações do Next local ficam em `node_modules/next/dist/docs/`; consulte-as antes de mudar APIs ou estrutura.

Frete fixo por estado: [tabela baseada na Hotprint](docs/FRETE-FIXO-HOTPRINT.md). Não exige acesso CWS.
