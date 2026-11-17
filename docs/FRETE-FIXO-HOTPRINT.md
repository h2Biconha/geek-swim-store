# Frete fixo GeekSwim — tabela baseada na Hotprint

Atualizado em 16/11/2026 (São Paulo). Publicado em https://geekswim-store.netlify.app na versão d7a65ea, em 16/11/2026.

Foram coletadas **37 cotações públicas, cobrindo 26 estados e o Distrito Federal**, com CEPs de referência validados no ViaCEP. A origem informada pela Hotprint é 08150-000. A consulta de referência usou a Camiseta Oversized Summer Break — Laranja, um dos produtos de R$149,90. A comparação inicial mostrou R$20,61 no PAC e R$13,84 no SEDEX para o CEP público 01001-000; o short retornou R$20,19/R$13,42 e o chinelo o mesmo valor da camiseta. Portanto não foi presumido que todos os produtos tenham uma cotação idêntica.

Fonte: [loja Hotprint](https://hotprinti.com.br/USER103I4952/product/c013fd45-de8b-41c6-960c-af5eb8f92f2e/). As observações completas, com CEP, cidade, UF, horário, valor e prazo, estão em `data/shipping-rates.json`. O script de coleta é uma ferramenta manual de pesquisa; o checkout não consulta nem depende da Hotprint.

## Critério da tabela

Para cada UF e modalidade, foi usado o **maior preço observado nas amostras**, arredondado para cima ao próximo múltiplo de R$5. Exemplo: R$24,30 vira R$25,00; R$75,25 vira R$80,00. Não foi adicionada uma taxa separada de embalagem. O preço cobrado é uma tarifa fixa da GeekSwim, e não uma promessa de reproduzir a tarifa exata da Hotprint para qualquer endereço.

A produção permanece em 5 a 8 dias úteis. O prazo de transporte exibido é o maior prazo observado por UF/modalidade, identificado como referência. Não é uma garantia para toda localidade e deve ser conferido antes de liberar o pagamento.

## Valores

| UF | PAC fixo | SEDEX fixo | CEPs observados |
| --- | ---: | ---: | ---: |
| AC | R$ 40,00 | R$ 75,00 | 1 |
| AL | R$ 40,00 | R$ 75,00 | 1 |
| AM | R$ 80,00 | R$ 95,00 | 2 |
| AP | R$ 40,00 | R$ 75,00 | 1 |
| BA | R$ 30,00 | R$ 50,00 | 1 |
| CE | R$ 50,00 | R$ 70,00 | 2 |
| DF | R$ 25,00 | R$ 35,00 | 1 |
| ES | R$ 25,00 | R$ 35,00 | 1 |
| GO | R$ 25,00 | R$ 35,00 | 2 |
| MA | R$ 40,00 | R$ 75,00 | 1 |
| MG | R$ 25,00 | R$ 35,00 | 2 |
| MS | R$ 25,00 | R$ 35,00 | 1 |
| MT | R$ 30,00 | R$ 50,00 | 1 |
| PA | R$ 35,00 | R$ 65,00 | 1 |
| PB | R$ 40,00 | R$ 75,00 | 1 |
| PE | R$ 50,00 | R$ 70,00 | 2 |
| PI | R$ 40,00 | R$ 75,00 | 1 |
| PR | R$ 25,00 | R$ 35,00 | 2 |
| RJ | R$ 25,00 | R$ 35,00 | 2 |
| RN | R$ 40,00 | R$ 75,00 | 1 |
| RO | R$ 40,00 | R$ 75,00 | 1 |
| RR | R$ 40,00 | R$ 75,00 | 1 |
| RS | R$ 25,00 | R$ 45,00 | 2 |
| SC | R$ 25,00 | R$ 35,00 | 1 |
| SE | R$ 40,00 | R$ 75,00 | 1 |
| SP | R$ 25,00 | R$ 25,00 | 3 |
| TO | R$ 35,00 | R$ 65,00 | 1 |

## Uso no site

O cliente informa o CEP; o servidor valida o CEP e determina a UF pelo ViaCEP. Não aceita UF ou valor inventados pelo navegador. A página do produto mostra a referência para uma unidade. Sacola e checkout permitem escolher PAC ou SEDEX e incluem o frete no resumo.

O padrão escolhido pelo proprietário é um pacote de 1 kg e 36 × 26 × 5 cm para até três itens, incluindo camisetas, shorts, óculos e chinelos. Cestas mistas somam as quantidades em um único pacote. Pedidos maiores continuam sob cotação específica; a tabela não é multiplicada por item nem extrapolada para outros volumes. As dimensões devem ser conferidas fisicamente com o fornecedor.

O servidor recalcula a escolha ao salvar, confere versão e preço e guarda o frete no pedido. A liberação administrativa de pagamento deve preservar esse valor; divergências são rejeitadas. Uma alteração de CEP, quantidade ou itens invalida a seleção e exige novo cálculo. A confirmação de disponibilidade e do prazo efetivo pela equipe continua fazendo parte da operação.

**Diferenças entre o frete fixo vendido e o custo real cobrado pela Hotprint ficam por conta da GeekSwim.** As amostras não abrangem todos os CEPs: rever a tabela a partir das postagens reais, principalmente destinos do interior e áreas remotas. Os preços dos produtos não foram alterados.

## Configuração e testes

`GEEK_SWIM_SHIPPING_MODE=fixed` é o padrão e está definido no arquivo de hospedagem. Não exige credenciais CWS. `correios` conserva o adaptador oficial como opção futura; requer as credenciais descritas em `docs/FRETE-CORREIOS.md`.

`npm run test:shipping:fixed` verifica cobertura das 27 UFs, derivação dos valores, CEP, preço adulterado, versão antiga, cestas, persistência do frete e total do pedido. Os testes normais não acessam serviços reais. A verificação manual com um CEP público no ViaCEP também passou.

## Publicação conferida

Commit de produção: `d7a65ea8e6502f515063aa1872e8735988b792e6`. Implantação Netlify `6afb8784df702487ba1f0adc`, publicada. O endpoint real respondeu com os valores esperados para SP (PAC/SEDEX R$25), MG (PAC R$25/SEDEX R$35) e AM (PAC R$80/SEDEX R$95). Origem externa indevida retornou 403.

No navegador, uma camiseta de R$149,90 resultou em R$174,90 com PAC e R$184,90 com SEDEX para o CEP público de exemplo de Belo Horizonte. O CEP de teste foi removido da preferência da sacola após a conferência; o item original foi preservado. Nenhum pedido ou pagamento foi criado. Captura: `output/frete-fixo/sacola-sedex.jpg`; relatório: `output/frete-fixo/publicacao.json`.

A publicação usou uma versão isolada de frete, preservando as demais alterações locais pendentes. A versão publicada passou em build, lint e onze grupos de testes. A suíte ampla do diretório de trabalho teve uma falha de cache ao recuperar produto na suíte admin; essa mesma suíte passou na versão isolada publicada.
