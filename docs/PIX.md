## Checkout imediato com frete grátis — atualização de 14/11/2026

O proprietário autorizou frete grátis em todas as compras. A configuração local GEEK_SWIM_FREE_SHIPPING=true libera automaticamente a cotação de novas reservas com todos os preços definidos, usando os preços do servidor e frete zero. O QR, total e Copia e Cola aparecem na própria sacola após finalizar a reserva. Itens sob consulta continuam exigindo definição de preço. As instruções de liberação manual abaixo se aplicam quando a configuração de frete grátis está desativada.

A tela verifica pendências a cada cinco segundos, por até cinco minutos, pausando em aba oculta e cancelando ao sair; encerra as consultas quando o QR aparece. A verificação é da liberação da cobrança, não do recebimento bancário. Nenhum pagamento é marcado como confirmado automaticamente.

# Pix direto — GeekSwim

Implementado em 14/11/2026 a pedido do titular. Chave celular, nome e cidade foram informados pelo proprietário e configurados em `.store/pix.json`, fora do Git. O arquivo é privado, mas o conteúdo necessário ao pagamento é enviado intencionalmente ao cliente em `/api/payments/pix`; chave Pix e recebedor não são segredos de autenticação.

## Valor por reserva — atualização

No painel, a seção **Liberar Pix com valor exato** lista reservas. Informe o frete em reais e use **Confirmar frete e liberar Pix**. O servidor soma os preços salvos × quantidades e o frete; para produtos sob consulta, exige preço cadastrado no catálogo. Valor zero precisa ser explícito para frete grátis. O total é preservado depois da liberação, evitando QRs conflitantes; correções exigem nova reserva e orientação ao cliente para não pagar a anterior.

O cliente acessa o Pix na sacola ou em **Minha conta → reservas → Consultar Pix desta reserva**. O endpoint exige login e só entrega valores da própria conta. Valores enviados pelo cliente são ignorados. Antes da confirmação do frete, retorna pendência e não entrega QR genérico no lugar da cobrança.

As cotações ficam na tabela pix_quotes do banco de contas, com identificação do administrador e data de liberação. A referência da reserva é incorporada no QR. Trata-se de QR estático com valor preenchido, não cobrança dinâmica bancária: não existe confirmação instantânea, bloqueio de alteração no aplicativo do pagador ou expiração bancária garantida. Sempre conferir valor efetivamente recebido.

A conta informada pelo proprietário é pessoa física, sem API. A confirmação automática não foi ativada. Para isso será necessário habilitar um serviço bancário/PSP, validar as condições comerciais, configurar credenciais no servidor e autenticar notificações com reconciliação dos dados da cobrança. Não há acesso automático ao aplicativo Santander por chave celular.

## Uso

- Página `/pix` com QR Code, download PNG, Pix Copia e Cola e cópia com fallback manual.
- A sacola solicita o Pix da reserva após salvá-la; o QR só é liberado após o administrador confirmar o frete.
- Código estático BR Code com CRC-16 CCITT-FALSE, celular em formato +55, moeda BRL e cidade normalizada. Nome/cidade no payload respeitam limites de 25/15 caracteres; o nome completo informado continua na interface.
- QR Code gerado localmente no servidor, sem envio de dados a um gerador de imagens externo ou gateway. Nenhuma transferência é executada pelo site.
- A página genérica /pix continua sem valor fixo; páginas com ?reserva=ID usam o total autorizado pelo servidor. Produtos e frete ainda podem depender do atendimento. O cliente deve pagar somente o total combinado. O sistema não soma uma simulação de frete e não transforma preço sob consulta em zero.
- Configuração alternativa: variável `GEEK_SWIM_PIX_CONFIG_PATH`; para desativar, definir `enabled:false` no JSON. Nenhum parâmetro enviado pelo cliente pode trocar a chave do servidor.

## Confirmação e limites

O QR é estático, reutilizável e não confirma recebimento, nem possui vencimento bancário. A cobrança específica inclui a referência da reserva, mas não a concilia automaticamente. O cliente deve informar a referência da reserva ao atendimento; o lojista confere o crédito na conta Santander. Reservas mantêm o estado existente `request_prepared`, sem falsa indicação de pedido pago. Não há aprovação bancária automática, webhook, painel de conciliação ou controle financeiro nesta entrega.

O registro da chave, o nome real do beneficiário e o banco associado só podem ser confirmados pelo banco. O site utiliza os dados fornecidos pelo usuário; não consultou o DICT nem autenticou na conta Santander. Confira o beneficiário exibido pelo aplicativo antes de pagar. Não é necessário realizar um pagamento para testar a leitura do QR.

Sem cobrança de plataforma adicionada pelo projeto; eventuais tarifas bancárias seguem o contrato da conta. O QR público contém o celular do recebedor, conforme autorização do proprietário. Não existe senha ou token bancário no projeto.

## Verificação

`node scripts/check-pix.mjs` usa configuração temporária e decodifica a imagem com jsQR, verifica payload, checksum, cidade, chave, inexistência de valor fixo, método GET e desativação. Não faz transferências. Build, lint e TypeScript também devem passar.

Referência técnica: [Manual de Padrões para Iniciação do Pix — BCB](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf).
