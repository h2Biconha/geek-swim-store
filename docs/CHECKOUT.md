# Checkout próprio GeekSwim

Implementado em 14/11/2026. Página `/checkout`, acessível por **Finalizar compra** na sacola.

- Identidade visual da marca, layout em duas colunas no desktop e resumo antes dos dados em celular.
- Login dentro da página, cadastro existente com retorno ao checkout e sacola preservada.
- Seleção de endereço salvo ou preenchimento de endereço de entrega com validação e consulta de CEP existente. O endereço é validado novamente no servidor e salvo na reserva, sem alterar o perfil.
- Resumo de itens, quantidades editáveis, total em centavos e frete grátis conforme configuração autorizada pelo proprietário.
- Pix com QR Code, valor exato e Copia e Cola após finalizar; pedido e endereço visíveis no painel administrativo.
- Seleções sem preço completo não geram cobrança; alterações na seleção/endereço invalidam a exibição do Pix anterior na tela. O pedido anterior continua no histórico.
- Envio repetido por cliques simultâneos bloqueado na interface enquanto a requisição está em andamento. Não foi implementida idempotência de requisições entre sessões ou após perda de resposta de rede.

O checkout não cobra cartões, não coleta número/CVV e não confirma pagamentos automaticamente. Integração com adquirente/PSP e notificações bancárias autenticadas continuam pendentes. Não foi executada transferência ou pagamento nos testes desta entrega. A sacola não é apagada automaticamente ao gerar o Pix porque ainda não existe confirmação bancária.

Validação: build `.next/own-checkout`, ESLint, TypeScript, teste de administração/reserva/Pix com frete grátis, endereço válido persistido e endereço inválido recusado. Navegação sacola → checkout verificada no navegador. Desktop de 1350 px em duas colunas, mobile de 392 px sem transbordamento horizontal; console sem erros. Valores e conta visíveis na prévia são dados de teste já presentes no ambiente local.
