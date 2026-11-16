# Pagamentos Stripe — preparação e ativação

Atualizado em 16/11/2026, São Paulo.

## Estado real

A integração foi implementada e validada em ambiente de teste, sem movimentação financeira. A conta de produção é acct_1UcOzO7q08uEevmZ e a área de teste é acct_1UbWSg5MoZAgq7bZ. No painel Stripe, o status não apresentava tarefas ativas em 16/11/2026; a disponibilidade efetiva de cobranças e repasses ainda precisa ser confirmada em produção.

Webhook de produção criado e ativo com checkout.session.completed e checkout.session.async_payment_succeeded, escopo da própria conta e payload snapshot. Sua assinatura foi renovada e salva junto da chave restrita de produção nas variáveis secretas da Netlify, restritas a Builds, Functions e Runtime; prévias, branches, agentes e desenvolvimento local estão vazios. A chave e o segredo de teste permanecem no arquivo privado .env.stripe.local.

O proprietário não dispõe de orçamento para domínio: manter geekswim-store.netlify.app. Não comprar domínio, contratar assinatura ou ampliar o plano da hospedagem.

## Fluxo implementado

1. Cliente autenticado prepara o pedido com endereço e preços conferidos pelo servidor.
2. A equipe confirma disponibilidade, frete e prazo; libera o total em **Pedidos e pagamentos** no painel. Frete grátis só é aplicado se o proprietário configurar essa política expressamente.
3. Cliente abre **Continuar pagamento** na conta. O servidor cria ou reutiliza uma única Checkout Session Stripe por pedido, com preço total em BRL e cartão como método permitido.
4. Cliente paga na página hospedada pela Stripe. Dados de cartão não passam pela loja.
5. O webhook valida a assinatura do corpo bruto e consulta a sessão diretamente na API Stripe. Confere sessão, pedido, cliente, moeda, valor e ambiente. Somente `payment_status=paid` confirma recebimento.
6. Confirmação, auditoria e evento de integração ficam na mesma transação. Eventos repetidos não geram novo recebimento ou nova saída para automação. A outbox apenas persiste eventos; nenhum n8n foi configurado.

O retorno do navegador à loja não confirma pagamento. Cancelamento ou expiração encerra a sessão Stripe antes de liberar estoque. Uma sessão concluída impede o encerramento enquanto aguarda confirmação. Estado Stripe pago não é confirmado manualmente pelo painel quando o modo Stripe está ativo.

## Configuração necessária

Variáveis privadas do servidor, nunca `NEXT_PUBLIC_` e nunca Git:

- `STRIPE_SECRET_KEY`: chave da conta no ambiente correto.
- `STRIPE_WEBHOOK_SECRET`: segredo do endpoint configurado para o mesmo ambiente.
- `STRIPE_MODE`: `test` durante homologação; `live` para vendas reais.
- `STRIPE_PAYMENTS_ENABLED`: manter `false` até concluir homologação.

Interface: `NEXT_PUBLIC_CHECKOUT_MODE=stripe` exige novo build e foi configurado na produção da Netlify. O arquivo netlify.toml mantém `reservation` por padrão e define `stripe` para o contexto de produção. A origem está configurada com HTTPS no domínio da Netlify.

Endpoint: `geekswim-store.netlify.app/api/payments/stripe/webhook`.
Eventos: `checkout.session.completed` e `checkout.session.async_payment_succeeded`.

Chaves de produção devem ser enviadas exclusivamente às variáveis secretas de produção do projeto Netlify geekswim-store. Não colocar em prévias, branches, desenvolvimento, capturas ou chat. Antes de transmitir novas credenciais, obter autorização específica para a chave, destino e escopo.

## Antes de habilitar vendas reais

- Proprietário conclui a ativação e os dados de recebimento diretamente na Stripe. A conta já foi criada e o acesso Google confirmado.
- Conferir na API/painel que pagamentos e recebimentos da conta estão habilitados, sem exigências bloqueantes.
- Homologar com credenciais de teste: pagamento aprovado, recusado, abandonado, evento repetido e cancelamento. Verificar valor/frete, estoque, painel e conta do cliente. Testes locais com mocks não substituem essa homologação.
- Criar endpoint e credenciais no ambiente live; configurar como segredos de produção, testar entrega assinada e só então habilitar o modo Stripe.
- Não enviar pagamento real de teste ou movimentar dinheiro sem ação pessoal do proprietário.

Planos padrão Stripe não têm mensalidade, mas há taxa por transação e eventuais outras tarifas, conforme https://stripe.com/br/pricing. Não anunciar pagamentos “sem taxa”. Pix automático e parcelamento não foram configurados; não exibir esses métodos como disponíveis.

## Validação técnica

`npm test` inclui nove grupos, com testes Stripe de divergência de valor/moeda/cliente/ambiente, propriedade de pedido, criação/reutilização de sessão com API simulada, confirmação atômica, repetição de eventos, assinatura bruta/adulterada, autenticação, origem e bloqueio sem configuração. Testes usam bancos e dados temporários, sem cobrança real. Log privado: `.store/stripe-validation.log`.

Homologação adicional com a API Stripe real, exclusivamente em teste e bancos locais temporários: chave e conta verificadas; criação/reutilização da Checkout Session com preço aprovado; valor e BRL conferidos; evento assinado que alega pagamento não confirma pedido quando a API informa unpaid; cancelamento encerra a sessão na Stripe. Nenhum dinheiro movimentado. Relatório anterior: output/infraestrutura/stripe-homologacao.json. A disponibilidade da conta e a entrega do webhook em produção precisam de verificação separada.

O checkout hospedado foi concluído com cartão fictício em ambiente de teste. Uma confirmação assinada foi processada duas vezes e registrou o pedido pago uma única vez; uma simulação separada de cartão recusado também foi validada pela API Stripe em teste. Isso não verifica a entrega automática de evento real em produção. Um diagnóstico anterior do endpoint de teste retornou 200 com assinatura válida e 400 com corpo adulterado.

Referências: https://docs.stripe.com/checkout/fulfillment.md?ui=full-page e https://docs.stripe.com/events/manage-webhook-endpoints.
