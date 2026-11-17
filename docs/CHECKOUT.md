# Checkout GeekSwim

Atualizado em 16/11/2026. Implementação local; a publicação e a validação live são etapas separadas.

O cliente entra na conta, escolhe produtos e entrega e usa **Finalizar e pagar com cartão**. Produtos com preço cadastrado e frete fixo validado (ou frete grátis autorizado) geram total automaticamente no servidor. A página abre a Stripe sem exigir liberação manual no painel. Cestas sem cotação não recebem um frete fictício.

O pedido é salvo antes de abrir o pagamento. Falhas de rede ou abandono permitem retomá-lo na conta. A chave da solicitação e a idempotência da sessão evitam pedidos e cobranças duplicados. Número de cartão e CVV são preenchidos na Stripe.

A tela de pagamento e a conta consultam o servidor a cada dez segundos quando visíveis. Para um pedido pendente com sessão Stripe, o servidor busca o estado na API oficial, confere identidade e total e registra pago somente após confirmação. O webhook continua ativo como caminho complementar. Repetições registram uma única confirmação e um único evento de integração.

O acompanhamento inclui pagamento, preparação, envio e conclusão. Os status de logística dependem da atualização da equipe; não há integração automática com o painel Hotprint. E-mails não são enviados sem provedor configurado.

Testes usam bancos temporários e API Stripe simulada: abertura automática, total com frete, retomada, pagamento pendente/pago, divergência de valor, isolamento entre clientes e duplicidade entre consulta e webhook. Nenhum pagamento real é feito. Consulte [Stripe](PAGAMENTOS-STRIPE.md) para os requisitos de ativação em produção.

Validação local: build, lint, TypeScript, 14 grupos de testes e quatro cenários de navegador em build de produção aprovados. A suíte de catálogo apresentou uma falha intermitente na recuperação de produto arquivado em uma execução; passou na execução final. A validação não comprova cobrança ou repasse live.
