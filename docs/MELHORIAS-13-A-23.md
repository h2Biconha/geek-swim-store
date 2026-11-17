# Melhorias 13 a 23 — implementação local

Data: 16/11/2026, São Paulo. Este documento descreve o código local; não comprova publicação, homologação comercial ou configuração de serviços externos. Atualização posterior do frete: origem Hotprint identificada e integração direta com Correios implementada; ver [estado atual do frete](FRETE-CORREIOS.md). O proprietário ainda não tem acesso CWS.

| Item | Implementação | Pendência externa |
| --- | --- | --- |
| 13 — pagamentos | Intenção Stripe persistida antes da chamada externa; sessão idempotente recuperável; testes locais de valor, assinatura, duplicação, timeout e bloqueios. | Homologar aprovado, recusado, abandonado e webhook em ambiente Stripe de teste. Confirmar habilitação cadastral/bancária antes de cobranças reais. |
| 14 — frete | Retirados prazos e serviços ilustrativos do produto e da resposta da Nova. Consulta localiza o endereço e informa confirmação pela equipe. | Proprietário está verificando CEP de origem. Também faltam transportadora, embalagens, pesos e dimensões para cotação. |
| 15 — estoque/fornecedor | Painel passa a mostrar pendências cadastrais de estoque, preço, foto, fornecedor e medidas. Estoque desconhecido continua sob consulta. | Conferir amostras, quantidades por variação e prazos de produção. O estoque atual é por produto, não por SKU/variação. |
| 16 — condições comerciais | Texto de entrega alinhado ao fluxo real, sem prazo fictício. Painel lembra a confirmação de frete, produção e condições de troca. | Responsável precisa fornecer e revisar condições de trocas, devoluções, postagem e atendimento antes da venda. Não foram inventadas regras comerciais ou prazos legais. |
| 17 — backup cloud | Dump PostgreSQL em snapshot consistente, download das mídias do bucket, validação de referências do catálogo, hashes e comando de ensaio de restauração em banco vazio. Backup SQLite recusa operação cloud. | Instalar utilitários PostgreSQL compatíveis e executar backup/restauração com credenciais autorizadas. Definir retenção, cópia externa protegida e periodicidade. |
| 18 — concorrência | Pool limitado configurável, limite de espera por trava e timeout de transação ociosa; chamadas Stripe fora da transação de estoque. | Medir carga em PostgreSQL. A trava global de estoque foi preservada para manter a integridade do adaptador atual. Separação por recurso exige revisão adicional e testes reais de concorrência. |
| 19 — Stripe em transações | Criação/consulta/expiração externas precedem a transação final. Intenção durável conserva parâmetros e chave idempotente. Cancelamento revalida a referência sob trava antes de liberar estoque. | Homologar falhas e concorrência com API Stripe e PostgreSQL reais. |
| 20 — limites persistentes | Limites da Nova passaram para o banco com atualização atômica, limite global e teto diário de chamadas ao modelo. | Medir limites sob tráfego real. |
| 21 — identidade de rede | IP Netlify aceito apenas no runtime Netlify; proxy genérico exige opção explícita e endereço válido. Clientes autenticados têm limite adicional por conta. | Conferir o cabeçalho de IP em produção. Sem IP confiável, a Nova usa limite global; não inventa identidade a partir de cabeçalhos livres. |
| 22 — recuperação | Página, API, token aleatório de uso único, hash, validade de 30 minutos, invalidação de sessões, proteção de origem e limites. E-mail vai à fila, com payload criptografado; fragmento removido da URL ao abrir. | Não há serviço de e-mail. Configurar remetente verificado, Resend e processador antes de ativar. |
| 23 — outbox | Processador com claim persistente, retentativas, backoff, teto de oito tentativas, reenvio administrativo e chave idempotente. Função Netlify agendada a cada cinco minutos após publicação. | Não há destino de webhook. Configurar endpoint HTTPS, token e segredo do processador para notificações externas. |

## Antes de publicar

1. Aplicar `infra/supabase/002-operations.sql` ao banco correto com credenciais autorizadas. A aplicação cloud não cria tabelas automaticamente. O arquivo é adicional: não executar novamente a migração inicial de dados.
2. Configurar `GEEK_SWIM_DB_POOL_MAX`, considerando o número total de instâncias. Padrão 3, intervalo de 1 a 10. A trava global de estoque continua intencionalmente ativa.
3. Executar `npm run lint`, `npx tsc --noEmit` e `npm test`.
4. Publicar e verificar migração, login administrativo e rotas privadas. Esta tarefa não publicou alterações.
5. Só habilitar pagamentos reais após homologação e conferência do estado da conta. O código não altera segredos nem habilita cobranças por conta própria.

## Recuperação de senha e entrega de eventos

O proprietário informou que ainda não possui serviço de e-mail nem webhook. Os dois fluxos ficam preparados, sem contratação ou disparo real durante o desenvolvimento.

Para recuperação, configurar `RESEND_API_KEY`, `GEEK_SWIM_EMAIL_FROM`, `GEEK_SWIM_SITE_ORIGIN` HTTPS e `GEEK_SWIM_OPERATIONS_TOKEN`. O remetente precisa ser verificado pelo provedor. A chave Resend é usada para derivar a chave de criptografia dos pedidos de recuperação na outbox; sua rotação invalida payloads antigos. Pedidos existentes devem expirar e ser solicitados novamente.

O pedido de recuperação devolve a mesma mensagem para e-mail existente, desconhecido ou conta social. O envio acontece em segundo plano, para que o tempo de resposta do provedor não exponha a existência da conta. Links não são enviados ao cliente na resposta da API nem registrados em logs. O token fica no fragmento da URL, que não é enviado na requisição HTTP; a página o remove do histórico ao abrir.

Para eventos `order.paid`, configurar `N8N_WEBHOOK_URL` HTTPS e `N8N_WEBHOOK_TOKEN`. O destino recebe `Idempotency-Key`, `X-GeekSwim-Timestamp` e assinatura HMAC SHA-256 de `timestamp + "." + corpo`. Deve validar assinatura, tolerância de horário e deduplicar pelo ID antes de executar efeitos. A entrega é pelo menos uma vez; uma falha depois de o destino aceitar pode gerar repetição com o mesmo ID.

`POST /api/operations/outbox` exige `Authorization: Bearer GEEK_SWIM_OPERATIONS_TOKEN`. A função `netlify/functions/process-outbox.mts` chama esse endpoint a cada cinco minutos quando houver configuração. Não envia mensagens sem destino configurado. Cada lote tem até dois eventos, com timeout de oito segundos por envio; falhas têm espera exponencial de 30 segundos a uma hora e param após oito tentativas. A chamada agendada tem timeout de 25 segundos, dentro do limite de 30 segundos das [funções agendadas Netlify](https://docs.netlify.com/build/functions/scheduled-functions/). A área **Operação, estoque e notificações** no painel permite consultar pendências e reabrir eventos esgotados. Recuperações expiradas são descartadas sem envio. O volume do lote precisa ser revisto quando o tráfego aumentar.

## Backup e ensaio de restauração

Com variáveis privadas injetadas no ambiente e utilitários `pg_dump`/`pg_restore` compatíveis com o servidor:

```powershell
npm run backup:cloud
npm run backup:cloud:check -- CAMINHO_DO_BACKUP
# Usar uma conexão de banco DESCARTÁVEL que ainda não tenha schema geekswim:
npm run backup:cloud:restore-check -- CAMINHO_DO_BACKUP
```

A última etapa exige `GEEK_SWIM_RESTORE_TEST_DATABASE_URL`. Recusa a mesma conexão de produção e qualquer destino que já tenha schema `geekswim`. O dump é restaurado em uma transação; o destino é preservado para inspeção. A verificação compara contagens das tabelas e verifica os arquivos de mídia localmente. Não restaura objetos no Storage remoto nem apaga ambientes.

O backup exporta o schema privado `geekswim`, seus dados e todos os objetos do bucket configurado. As mídias da loja têm nomes imutáveis; alterações externas simultâneas de objetos devem ser evitadas durante o backup. A rotina verifica tamanho e presença das imagens do catálogo, além de SHA-256 de cada arquivo salvo. O manifesto não inclui credenciais. O dump contém dados pessoais e hashes de acesso: guardar fora do repositório, com acesso restrito, e manter cópia externa protegida. Só existe manifesto de conclusão depois de todos os passos aprovarem.

Backups do banco não contêm os arquivos do Storage, conforme a [documentação Supabase](https://supabase.com/docs/guides/platform/backups). A separação entre dump e cópia das mídias é necessária.

## Dados que faltam para fechar a operação

- CEP de origem — retomar com o proprietário ao final, conforme solicitado.
- Transportadora/serviço, peso e dimensões por embalagem.
- Quantidades por cor/tamanho, confirmação física e fornecedor.
- Produção, despacho, atendimento e condições comerciais revisadas.
- Remetente e serviço de e-mail; webhook de notificações.
- Homologação Stripe e ensaio real de backup/restauração cloud.

Referências de implementação: [IP Netlify](https://answers.netlify.com/t/upcoming-change-stripping-exposed-netlify-headers-from-function-and-proxy-requests/52665), [idempotência Resend](https://resend.com/changelog/idempotency-keys).

## Validação desta entrega

Build de produção com Turbopack, TypeScript, lint e dez grupos de testes locais aprovados. A suíte adicional cobre recuperação, limites atômicos, claims, autenticação das rotas, falhas/reenvios da outbox e integridade/caminhos do backup. Serviços de e-mail, webhook, IA e banco cloud são desativados ou simulados nos testes. O primeiro build restrito encontrou erro de permissão em `.next`; a execução com permissão de build local concluiu. Os utilitários `pg_dump` e `pg_restore` não foram encontrados neste ambiente; não houve backup nem restauração contra Supabase real.
