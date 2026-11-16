# Frete — integração direta com os Correios

Atualizado em 16/11/2026, São Paulo. Implementação local, sem publicação ou credenciais de produção. A modalidade padrão passou a ser a [tabela fixa baseada na Hotprint](FRETE-FIXO-HOTPRINT.md); este documento descreve o adaptador oficial opcional.

## Operação definida

O cliente compra na GeekSwim. A Hotprint produz e despacha diretamente para o endereço do cliente. A origem é **08150-000**, em São Paulo; o destino muda conforme o CEP informado no produto, na sacola ou no endereço do checkout. O endereço pessoal do proprietário não foi colocado no código.

A [central de ajuda da Hotprint](https://hotprinti.com.br/ajuda/categorias/perguntas/13/2facd6cb-073d-492f-8800-10d056f0bf00/) informa PAC/SEDEX e um pacote de referência para até três camisetas: 1.000 g, comprimento 36 cm, largura 26 cm, altura 5 cm. O site da loja consultado também exibe SEDEX HOJE em algumas simulações; esta implementação começa com PAC/SEDEX, conforme o escopo confirmado.

O prazo da GeekSwim foi definido em **5 a 8 dias úteis de produção, mais o transporte**. Esse intervalo aparece nas páginas de produto atuais da Hotprint. A central de ajuda menciona um intervalo anterior de 3 a 5 dias úteis; foi adotado o intervalo mais conservador das páginas atuais. Confirmar periodicamente o prazo com o fornecedor. Não se usa a data máxima de uma postagem feita hoje como promessa de entrega de uma peça ainda em produção.

Não há taxa extra de embalagem: o valor exibido corresponde ao `pcFinal` retornado pelos Correios, convertido para centavos, sem margem ou custo adicional inserido pela aplicação. Não se trata de promessa sobre o custo interno do fornecedor.

## O que foi implementado

- `POST /api/shipping/quote` recebe CEP de destino, IDs e quantidades. Preços, origem, medidas e códigos de serviço não são aceitos do navegador.
- O servidor confere os produtos publicados, define o pacote e consulta as APIs oficiais de Preço e Prazo. Nenhuma leitura automática da página da Hotprint foi mantida.
- Até três itens, inclusive em linhas diferentes ou cestas mistas, usam um único pacote. Em 16/11/2026 o proprietário confirmou expressamente estender o pacote de referência a óculos, chinelos e shorts. Um par de chinelos conta como um item. Não se multiplica o frete pelo número de peças.
- O padrão de 1 kg e 36 × 26 × 5 cm cobre camisetas, óculos, chinelos e shorts por escolha do proprietário. Essa extensão precisa ser conferida fisicamente com o fornecedor para evitar diferença de postagem. Volumes acima de três itens e outros tipos de produto exigem uma regra adicional.
- Transporte e produção são apresentados separadamente, sem alterar o prazo retornado pela transportadora. Restrição de entrega domiciliar é informada quando os Correios retornam `N`.
- Autenticação só no servidor: token vigente ou geração via usuário, senha de API e cartão. Tokens gerados têm cache limitado à validade; falha 401 descarta o cache para a próxima tentativa.
- CEP e características do pacote são transmitidos aos Correios. Não são enviados CPF, nome, telefone, e-mail ou endereço completo nessa consulta.
- Há limite de requisições, timeout, limite de resposta, cache de cinco minutos por destino/pacote/credencial e tratamento de indisponibilidade. Só há preço quando a resposta é válida; falha não vira frete zero.

A cotação aparece no produto, na sacola e no checkout. O fluxo de pagamento existente continua dependendo da confirmação do total e disponibilidade pela equipe. Nenhuma etiqueta é comprada e nenhum pedido é criado na Hotprint por essa integração. A cotação ainda não substitui a liberação administrativa do frete do pedido.

## Estado de ativação

O proprietário informou que **ainda não possui acesso aos Correios Web Services**. Portanto a integração está implementada e testada com respostas simuladas, mas os valores reais não estão ativos.

Segundo os [manuais de Preço](https://www.correios.com.br/atendimento/developers/manuais/manual-api-preco-1) e [Prazo](https://www.correios.com.br/atendimento/developers/manuais/manual-api-prazo), o acesso requer contrato/cartão habilitado para essas APIs. As duas operações usadas são `POST /preco/v1/nacional` e `POST /prazo/v1/nacional`, com Bearer Token. Os campos de origem/destino, massa, dimensões e serviço seguem os exemplos oficiais. Há respostas parciais: uma modalidade indisponível é omitida sem inventar preço ou prazo.

Ter o mesmo CEP de origem, peso e pacote não garante o mesmo preço da Hotprint: a tabela aplicada depende também dos serviços, adicionais e condições comerciais da credencial utilizada. A equivalência precisa ser homologada com o fornecedor.

## Configuração privada

Variáveis de exemplo em `.env.example`. Não colocar credenciais no Git, no navegador ou no chat.

- `CORREIOS_ENVIRONMENT`: `production` ou `homologation`. A aplicação em produção não exibe cotações de homologação.
- `CORREIOS_API_TOKEN`: token vigente, com troca manual ao expirar; **ou** `CORREIOS_USER`, `CORREIOS_API_PASSWORD` e `CORREIOS_POSTING_CARD` para autenticação por cartão.
- `CORREIOS_CONTRACT` e `CORREIOS_REGIONAL`: opcionais; informar os dois quando a consulta precisar explicitar o contrato.
- `CORREIOS_PAC_SERVICE` e `CORREIOS_SEDEX_SERVICE`: códigos habilitados no contrato, inicialmente `03298`/`03220`, sujeitos à validação comercial.
- `GEEK_SWIM_SHIPPING_PARCEL_RULES`: regras adicionais para pacotes previamente conferidos.

O [manual de autenticação](https://www.correios.com.br/atendimento/developers/manuais/manual-uso-da-api-token) descreve o endpoint `/token/v1/autentica/cartaopostagem` e o uso de Basic com usuário e senha de API do CWS. Essa senha é distinta do login público da loja Hotprint.

Formato de uma regra adicional, sem valores de exemplo que possam ser confundidos com medidas reais:

```text
[{"productIds":["ID_DO_PRODUTO"],"maxItems":QUANTIDADE_CONFIRMADA,
  "parcel":{"weightGrams":PESO_CONFIRMADO,"lengthCm":COMPRIMENTO_CONFIRMADO,
            "widthCm":LARGURA_CONFIRMADA,"heightCm":ALTURA_CONFIRMADA}}]
```

As unidades são gramas e centímetros, com inteiros positivos. Regras adicionais só se aplicam quando todo o carrinho couber no conjunto de IDs e no limite de peças. O pacote padrão dos acessórios foi escolhido pelo proprietário; medidas de envio devem ser conferidas com a Hotprint.

## Verificação

`npm run test:shipping` cobre CEP variável, origem, pacote agregado de até três itens, cotações em centavos, ausência de taxa de embalagem, produção separada, restrições de entrega, autenticação, serviços indisponíveis, erros externos e proteção da API da loja. O teste substitui as chamadas externas por respostas locais.

Antes de ativar: obter acesso autorizado ao CWS, conferir códigos/tabela, informar embalagens pendentes, testar diferentes destinos e cestas e comparar com o valor cobrado pela Hotprint. Publicação e homologação externa permanecem pendentes.
