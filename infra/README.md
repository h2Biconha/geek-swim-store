# Infraestrutura GEEK SWIM

Estado em 16/11/2026: produção pública em https://geekswim-store.netlify.app, hospedagem Netlify Free e banco/imagens Supabase. Conferência externa aprovada. Pagamentos e n8n continuam pendentes. O plano abaixo documenta a preparação histórica; para o estado atual e instruções de operação, consultar [DEPLOYMENT-SUPABASE-NETLIFY.md](../docs/DEPLOYMENT-SUPABASE-NETLIFY.md) e output/infraestrutura/publicacao.json.

## Decisões técnicas

- Preservar catálogo, clientes, hashes de senha, identidades sociais e pedidos. Não copiar sessões ativas para o novo ambiente; pedir novo login após a migração.
- Migrar o banco SQLite para PostgreSQL do Supabase e as fotos para Supabase Storage. O site ainda precisa da adaptação das funções síncronas de banco, dos joins entre bancos e das transações de estoque. Definir variáveis não realiza essa migração.
- Usar conexão de transação/pooler para funções Vercel, com TLS e parâmetros adequados ao driver. Não manter arquivos SQLite ou uploads como persistência da hospedagem.
- Configurar Stripe em ambiente de testes. Criar cobrança usando preço e frete validados no servidor. Confirmar pedidos por webhook com assinatura, idempotência e verificação de valor/moeda. A página de retorno do checkout não confirma pagamento.
- Automatizar no n8n apenas após a gravação confirmada do pedido. Usar eventos persistidos com reenvio e chave idempotente; falhas de automação não devem desfazer pagamentos. Configurar autenticação do webhook. Não enviar senhas, tokens ou documentos pessoais nos eventos.
- Implantar primeiro uma prévia protegida, sem abertura ao público. Não trocar domínio, ativar cobranças reais nem contratar plano pago sem definição de conta/custo.

## Preparação já executada

`node scripts/prepare-cloud-migration.mjs`: cópia consistente dos dois bancos e das 27 imagens usadas no catálogo, com integridade e SHA-256, na pasta privada `.store/cloud-migration/`. O inventário sem dados pessoais fica em `output/infraestrutura/inventario.json`.

`node scripts/check-cloud-readiness.mjs`: verifica pendências sem exibir segredos, sem chamadas externas e sem mudar dados. Retorno 1 significa que ainda não há condições de implantar. É o estado esperado enquanto faltam conexões e a adaptação do backend.

`.vercelignore` exclui bancos, credenciais, bibliotecas ZIP/PSD, relatórios e arquivos de trabalho do envio de código à Vercel.

## Próximas etapas dependentes de acesso

1. Confirmar projeto/organização do Supabase e criar ambiente de prévia com acesso restrito.
2. Implementar e testar backend PostgreSQL; manter a instalação local para recuperação.
3. Aplicar schema, migrar dados e comparar contagens e hashes das imagens. Validar isolamento entre clientes e acesso administrativo.
4. Configurar Stripe sandbox, endpoints assinados e teste de pagamento aprovado, recusado, repetido, atrasado e expirado, sem transação real.
5. Definir conta/instância n8n e destino dos eventos. Não há contratação nem instância configurada nesta etapa.
6. Vincular projeto Vercel, configurar variáveis somente no servidor e implantar prévia protegida.
7. Testar cadastro, login, variações, estoque, frete, checkout, pagamento, automação, recuperação e backup no ambiente externo.

## Fontes oficiais consultadas

- [Supabase: conexão PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase Storage](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- [Stripe: confirmação de pagamentos](https://docs.stripe.com/checkout/fulfillment)
- [Vercel: limites de funções](https://vercel.com/docs/functions/limitations)
- [n8n: hospedagem](https://docs.n8n.io/hosting/)

Esta documentação descreve a preparação e as decisões. Não é comprovação de integração, migração ou implantação concluída.
