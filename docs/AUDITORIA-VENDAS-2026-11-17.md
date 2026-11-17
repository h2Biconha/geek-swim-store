# Auditoria da operação de vendas

Revisão de 17/11/2026, São Paulo. Escopo: código, infraestrutura e fluxo de compra. Cadastro, seleção de produtos, preços comerciais, estampas e estoque físico não fazem parte desta auditoria e não foram alterados.

## Resultado técnico

- Loja pública acessível por HTTPS; banco e armazenamento persistentes no Supabase.
- Cadastro, login, sessão, sacola, totais, reserva, cancelamento e histórico de pedidos cobertos por testes isolados.
- Frete fixo mantido. A seleção e o valor são conferidos no servidor e persistidos no pedido. A tabela tem 27 UFs. O pacote padrão aceita até três itens compatíveis; volumes maiores ou fora do padrão exigem atendimento.
- Stripe de produção habilitada no servidor. Conta consultada no painel/API em modo live: cobranças, repasses e cartão ativos, sem exigências pendentes. Um checkout live já registrado retornou 200, BRL e método cartão; estava não pago. Não houve cobrança real durante a auditoria.
- Webhook ativo para `checkout.session.completed` e `checkout.session.async_payment_succeeded`, no endpoint da própria loja. A confirmação confere assinatura, propriedade, moeda, total e modo; a consulta autenticada à Stripe também pode reconciliar o pagamento.
- Painel exige sessão administrativa distinta. Cookie administrativo Secure, HttpOnly e SameSite Strict conferido no site publicado.
- Banco conferido em transação somente de leitura: 24 tabelas com RLS, 12 chaves estrangeiras, nenhum registro órfão, nenhuma divergência de propriedade, JSON válido e nenhum acesso público às tabelas. TLS verificado.
- Consulta npm das dependências de produção: zero vulnerabilidades conhecidas no momento da auditoria.
- Backup criptografado no Google Drive registrado em 17/11/2026, privado e verificado. A rotina diária depende deste computador/Codex disponíveis.

## Correções desta revisão

1. Falhas ao encerrar pagamentos de pedidos expirados podiam propagar erro para catálogo, conta e checkout. A limpeza agora adia o lote sem liberar o estoque nem alterar o pedido indevidamente. A próxima tentativa pode recuperar a operação. Um teste de regressão reproduziu a falha antes da correção e passou depois dela.
2. CEP comercial 04548-000 acrescentado à identificação pública, conforme informado pelo responsável. O número comercial continua não informado; nenhum número foi inventado. O CEP de origem interna do frete não foi alterado.

## Validação

Compilação de produção, lint e TypeScript aprovados. Quinze grupos de testes isolados, incluindo a nova regressão de expiração, aprovados. Seis cenários de navegador desktop/celular aprovados: quatro do fluxo de compra/SEO e dois adicionais de cadastro pela interface, retorno ao checkout, troca de senha, recusa da senha antiga, novo login e preservação da sacola. A identificação da publicação fica no relatório de entrega. Na produção anterior à atualização, passaram 23 páginas, 32 imagens, cabeçalhos e proteção de caminhos privados.

Testes de pagamento usam bancos descartáveis e respostas simuladas. A conta/API Stripe live foi consultada sem movimentação financeira. Esta auditoria não comprova uma venda real liquidada nem uma entrega real do webhook de pagamento em produção.

## Pendências e rotina do responsável

- E-mails de pedido e recuperação automática de senha continuam desativados, porque ainda não há serviço/remetente configurado. O acompanhamento pela conta continua disponível. A integração de e-mail foi testada com respostas simuladas; não houve envio real.
- Falta informar o número comercial para completar o endereço público.
- Cada pedido pago precisa ser encaminhado manualmente ao painel Hotprint. Após a postagem, registrar o código de rastreio e atualizar o estado no painel GeekSwim. Não há API Hotprint nem acompanhamento automático dos eventos dos Correios.
- Pagamento disponível nesta configuração: cartão via Stripe. Pix automático e parcelamento não foram homologados/ativados como opções de compra nesta revisão.
- Conferir a primeira venda real nos painéis GeekSwim e Stripe. Somente o estado de pagamento confirmado autoriza produção; o retorno do navegador não prova pagamento.

Não se deve anunciar operação integralmente automatizada: envio de e-mails, atendimento de volumes especiais e encaminhamento ao fornecedor dependem das condições acima.
