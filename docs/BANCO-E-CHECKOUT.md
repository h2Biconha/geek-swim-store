# Banco, persistência, conta, sacola e checkout

Validação de 17/11/2026, São Paulo.

## Banco e recuperação

O Supabase foi auditado com TLS verificado: 24 tabelas com RLS, sem permissões públicas nas tabelas, sem registros órfãos ou divergências de propriedade. As migrações `002-operations.sql` e `003-integrity.sql` estão aplicadas. A terceira acrescenta 12 chaves estrangeiras, vínculos compostos entre pedido e cliente, verificações de estoque/valores e índices de consulta. A referência da reserva de estoque é validada no commit, pois estoque e pedido são gravados na mesma transação.

Foram gerados dois backups completos em `.store/backups/`, incluindo dump PostgreSQL e 27 mídias com hashes SHA-256. O backup final é `cloud-2026-11-17T12-14-31-244Z`. Ele foi restaurado em outro PostgreSQL 17 local, restrito a loopback com TLS; contagens, RLS, relações, JSON e propriedade passaram novamente. O Supabase não foi usado como destino de restauração. Os arquivos são privados e não entram no Git.

O teste real do adaptador PostgreSQL encontrou e corrigiu uma tradução SQL incorreta: a coluna `automation_outbox.attempts` era confundida com a tabela `attempts`. A tradução agora qualifica tabelas nas posições FROM/JOIN/INTO/UPDATE, preservando colunas e referências. Há regressões automatizadas para esse caso.

No PostgreSQL restaurado foram verificados cadastro, login, senha incorreta, atualização de perfil, limites persistentes, sessão em outro processo, concorrência pela última unidade, idempotência do pedido, propriedade do total, cancelamento com devolução de estoque, rollback e confirmação Stripe sem evento duplicado. O banco é real; o provedor Stripe nesse teste é simulado, sem cobrança.

## Conta e sacola

Contas, sessões, pedidos e pagamentos ficam no servidor. A sacola permanece neste navegador, inclusive após recarga e login; não há sincronização de sacola entre dispositivos. O formato anterior da sacola continua legível.

Ao receber do servidor um pedido pago, a sacola retira somente as quantidades e os identificadores que pertencem àquele checkout. Itens acrescentados depois permanecem. Um registro local do pedido processado impede descontar novamente ao voltar à página. Pedido pendente ou pagamento indisponível preserva a seleção. Histórico deduplica o mesmo pedido retornado por uma repetição de requisição.

O checkout não reutiliza uma solicitação já paga ou encerrada para uma nova compra. O total e o frete continuam validados no servidor. Confirmações Pix e Stripe atualizam a conta antes de reconciliar a sacola.

O catálogo do servidor agora é lido por requisição, com reaproveitamento dentro da mesma renderização. Não há mais cache global que retenha um produto arquivado após sua recuperação. O teste exige o nome e o preço atuais já na primeira consulta depois de publicar ou recuperar a peça. O shell visual continua sendo pré-renderizado e o conteúdo aguarda a consulta ao banco em uma fronteira Suspense.

## Comandos

```powershell
# Somente leitura do banco autorizado; não imprime credenciais ou dados pessoais.
node --env-file=.env.cloud.local scripts/check-cloud-integrity.mjs

# GEEK_SWIM_PG_BIN pode apontar para a pasta dos utilitários oficiais PostgreSQL.
node --env-file=.env.cloud.local scripts/backup-cloud.mjs
npm run backup:cloud:check -- CAMINHO_DO_BACKUP

# Destino descartável, vazio e diferente da produção, com certificado configurado.
npm run backup:cloud:restore-check -- CAMINHO_DO_BACKUP

# Recusa destinos remotos. Usar PostgreSQL descartável em loopback, com TLS.
npm run test:postgres
npm test
npm run test:e2e
```

`test:postgres` exige `GEEK_SWIM_TEST_DATABASE_URL` e `SUPABASE_DB_CA_BASE64` do banco local, nunca os valores de produção. Os relatórios locais sem conteúdo pessoal ficam em `output/cloud-integrity-2026-11-17.json`, `output/restored-integrity-2026-11-17.json` e `output/postgres-integration-2026-11-17.json`.

## Limites externos

Recuperação de senha por e-mail e notificações externas continuam desativadas sem remetente/provedor configurado. Backup automático periódico e cópia em outro destino protegido não foram configurados. Os backups manuais e a restauração desta entrega foram efetivamente executados. Não há integração automática de pedidos com a Hotprint.

A publicação preserva o verificador de segredos. As exclusões são `GEEK_SWIM_SITE_ORIGIN` e `AUTH_BASE_URL`: ambas representam a URL pública, encontrada pelo scanner no canonical/sitemap e na documentação pública. Banco, chaves Stripe e os demais valores privados continuam sob verificação.
