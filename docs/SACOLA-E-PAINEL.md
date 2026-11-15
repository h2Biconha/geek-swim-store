# Sacola e painel — 14/11/2026

A sacola mostra subtotal, quantidade de itens, valor por linha e resumo atualizado ao adicionar/remover quantidades. Cálculos são feitos em centavos. Produtos sem preço não viram gratuitos: o subtotal conhecido aparece separado e o total fica a confirmar. Frete é confirmado no atendimento e somado na liberação administrativa do Pix, conforme a escolha do proprietário.

O catálogo público em `/api/catalog` lê os produtos publicados no servidor, sem metadados administrativos e sem cache. A sacola busca preços ao abrir; ao voltar à aba da loja também é feita atualização. Não há polling contínuo ou WebSocket. O formulário de compra usa o catálogo atualizado e a API de reserva continua validando preços e estoque no servidor.

Salvar no painel atualiza catálogo, sacola e valores de compra através dessas atualizações. O painel tem atalho para **Reservas e Pix**. Aumentos de quantidade respeitam estoque agregado entre tamanhos e limite por linha. Mudanças no conteúdo/preços da sacola invalidam a referência ativa de pagamento daquela seleção; a reserva anterior permanece no histórico, sem reaproveitar seu QR para um carrinho diferente.

Os preços do catálogo real não foram inventados nem substituídos. Para vender com totais numéricos completos, cadastrar os preços no painel administrativo. A confirmação bancária automática continua indisponível com a conta PF sem API.

Validação: build, lint, TypeScript, testes de cálculo em `scripts/check-cart.mjs` e regressão de administração/Pix. No navegador, ambiente temporário: uma peça R$129,90 → duas R$259,80; alteração administrativa para R$149,90 → subtotal de duas R$299,80; redução para uma R$149,90. Verificada largura mobile de 392 px sem transbordamento horizontal e sem erros de console. Screenshots em `public/previews/sacola-total-*` mostram preços fictícios desse ambiente, não preços aprovados da loja.
