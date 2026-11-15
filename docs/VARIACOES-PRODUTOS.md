# Variações de produto

## Cor e numeração no Chinelo Nuvem

O produto gs-021 possui `colorOptions` (Preto, Marrom, Bege, Verde-lima) e `sizeOptions` (33/34 a 43/44, seis opções confirmadas pelo proprietário). A API gera e valida 24 combinações no campo legado `sizes`, no formato `Cor · Numeração`, sem exigir migração dos pedidos. Os seletores são separados na página; adicionar à sacola exige escolher a numeração. A galeria acompanha a cor mesmo antes da escolha da numeração. Fotos vinculadas a uma cor são reutilizadas em suas seis numerações.

O painel oferece campos opcionais de cores e numerações e vincula as fotos por cor. O preço é R$ 149,90 por par, aprovado, e o estoque permanece sem quantidade definida. Testes de integração verificam 24 combinações, rejeição de numeração ausente, persistência da combinação no pedido, preço de servidor e foto por cor. O limite de opções válidas do produto passa a 100; cada código continua limitado a 20 caracteres para compatibilidade com os pedidos existentes.

Implementado em 15/11/2026 para Óculos Ácqua Polo — SM, cadastro único gs-018, Drop 01 SOLAR MODE.

O proprietário confirmou venda por unidade, sem kit. A1, A3 e A5 custam R$ 99,90 cada. A página diz “Valor por unidade”, “Escolha uma versão” e “Venda por unidade da versão selecionada”. Cada inclusão na sacola corresponde à versão selecionada. Comprar duas versões individualmente não transforma o produto em kit.

## Dados e fluxo

- `Product.selectionLabel`: Tamanho (padrão) ou Variação.
- O campo legado `sizes` armazena as opções válidas, mantendo a compatibilidade com sacola, reservas e histórico. Para os óculos: A1, A3, A5. O pedido preserva o código escolhido em `item.size`.
- `gallery[].variant` vincula cada foto à opção correspondente. Fotos sem vínculo são compartilhadas. A API administrativa recebe `imageVariants` na mesma ordem de `images`, valida o vínculo e preserva metadados de fotos já cadastradas em edições comuns.
- O preço e o estoque continuam pertencendo ao produto. Não há preço diferente ou estoque inventado por cor. Os óculos estão com estoque sob consulta, sem limite numérico fornecido pelo proprietário.
- `ProductPurchase` compartilha a escolha entre galeria e painel. `productForSelection` filtra fotos sem alterar o catálogo original. Cada variação abre primeiro sua foto com modelo.
- Sacola e checkout exibem Variação A1/A3/A5 e a imagem correspondente. Linhas com versões diferentes permanecem separadas. O servidor rejeita opções inexistentes e sempre usa o preço do catálogo, sem aceitar valores enviados pelo cliente.
- Nenhuma migração de banco foi necessária. O catálogo segue como payload JSON versionado no SQLite. O ID e a URL anteriores dos óculos foram preservados, sem criar três cadastros.

## Painel administrativo

Selecione “Variação” em “Selecionar por”, cadastre A1, A3, A5 nas opções e vincule cada foto pelo seletor “Variação da foto”. A primeira foto é a capa geral. Para cada opção, coloque a foto com modelo antes do mockup isolado. Até seis fotos por produto. Labels e tipos de vista existentes são preservados nas edições comuns.

## Validação

- Suíte completa `npm test`: oito grupos aprovados após implementar variações. Casos adicionais verificam filtragem de fotos, linhas distintas na sacola, totais, opção inexistente, vínculo inválido, manutenção da variação em edições, escolha preservada no pedido e preço controlado pelo servidor. Bancos temporários, sem pedidos reais de teste.
- ESLint e compilação de produção/TypeScript aprovados.
- Verificação HTTP: 34 páginas e 18 imagens, cabeçalhos e caminhos privados/inexistentes aprovados.
- Navegador: A1/A3/A5 trocam a galeria; A1 e A3 adicionados individualmente produziram duas linhas e R$ 199,80. A5 chegou ao resumo do checkout como Variação A5 por R$ 99,90. Nenhum pedido real foi finalizado; itens de teste removidos, sacola restaurada ao estado vazio inicial.
- Zoom e navegação entre fotos conferidos no computador e no layout de celular (392×797), sem rolagem interna desnecessária do modal. Guia dos acessórios não apresenta instruções de medidas de roupas.
- Miniaturas de sacola/checkout recebem `sizes="96px"`; lista de desejos, `120px`. Imagens publicadas em WebP, com fontes PNG e prompts fora do bundle público.

Arquivos em `output/oculos-catalogo-v001/`; evidência da página em `produto-publicado.jpg`. A estampa de impressão atual é a v003 branca, preservada separadamente. O dossiê antigo da Área de Trabalho é um snapshot anterior; esta atualização não altera aquele pacote automaticamente.
