# Medidas por modelagem

Atualizado em 15/11/2026. Botão Tabela de medidas junto à grade na página do produto, com tabela em texto, unidade cm, instruções e gabarito original expansível.

## Fonte

O ZIP tabela-medidas.zip traz somente uma ilustração sem grade válida. Nenhum número dessa imagem foi adotado.

Foram coletadas as imagens públicas das tabelas de https://hotprinti.com.br/produtos/, cruzando o ID do modal com o nome e a imagem do produto. Os originais, URLs e correspondências estão em output/biblioteca/medidas-fornecedor/fontes.json. Os arquivos oficiais indicam edição 2025; conferidos na página atual em novembro de 2026.

## Aplicação

Doze modelagens vinculadas de forma específica: Babylook, Oversized 30.1, Heavy Boxy, Malhão Suedine, Heavy Oversized, Super Oversized, Long-Line, Tradicional Premium, Tubular, Bermuda Moletom, Short Praia e Regata Machão.

Dados transcritos e conferidos visualmente em data/size-charts.ts. WebP dos gabaritos em public/size-charts/. A largura é plana, não circunferência. O aviso de variação de até 5 cm foi mantido onde consta na fonte. Na regata, o termo Manga foi preservado com nota remetendo à seta original.

As duas peças autorais publicadas mantêm a grade aprovada P/M/G/GG. As dez peças antigas tiveram grades genéricas substituídas pelos tamanhos que constam em seus gabaritos. Estoque e preços não foram alterados; uma tabela de medidas não comprova estoque. A cópia do catálogo anterior fica em catalogo-antes.json, no diretório privado de trabalho acima.

Não se atribuiu tabela de camiseta a acessórios, óculos, copos ou chinelo sem um gabarito confirmado.

## Verificação

- node scripts/check-size-charts.mjs: doze arquivos, estrutura das tabelas, medidas-chave e distinção entre modelagens.
- npm test: oito suítes aprovadas em build/bancos isolados.
- ESLint e compilação de produção aprovados.
- Conferidas no navegador as tabelas Babylook e Oversized, inclusive o gabarito expansível.
- Captura: output/biblioteca/medidas-fornecedor/babylook-no-site.jpg.

Build ativo: .next/measurements-final.
