# Summer Break — Drop 01 / SOLAR MODE

Publicado no catálogo local em 14/11/2026, mediante autorização do proprietário.

- Produto: Camiseta Oversized Summer Break — Laranja.
- Endereço: /produto/camiseta-oversized-summer-break-laranja.
- Coleção: Drop 01 / SOLAR MODE, /colecoes/solar-mode. URL anterior redirecionada.
- ID: gs-e501e677-a30e-42be-adfa-66034c9595f0.
- Referência: 01. Destaque: posição 1 na Home e na coleção.
- Preço: R$ 149,90, sem preço anterior ou promoção inventados.
- Grade aprovada: P, M, G, GG. Estoque numérico não informado: sob consulta.
- Cor: laranja. Modelagem: oversized unissex.
- Material informado pelo proprietário: 100% algodão, fio 30.1 super penteado; ribana 2×1, reforço na gola, ULTRA COTTON e amaciamento.
- Aplicações DTG: 8×8 cm peito esquerdo; 30×50 cm costas centralizadas.
- Todos os adicionais informados foram descritos no cadastro.
- Imagens: mockups de frente e costas derivados das bases laranja do ZIP enviado. Identificados como simulações na página, sem alegar fotografias reais.

## Administração

Cadastro persistido via API administrativa autenticada e conferido no painel. O salvamento também foi testado pela interface do painel. Acrescentados campos para edição, ordem de destaque, referência da coleção, modelagem, cor e tipo de imagem. Os campos são preservados ao editar.

Nome antigo do Drop 01 atualizado para SOLAR MODE nos dez registros que já pertenciam ao drop, preservando o restante do catálogo e a linha Essenciais. Referências anteriores deslocadas para 02–11, mantendo Summer Break como 01.

## Desempenho e organização

- Imagens WebP responsivas com next/image; preload na arte principal e imagem de campanha.
- Imagem de costas: original cadastrado 239616 bytes; variante de 384 px 33892 bytes (86% menor).
- Imagem de frente: original cadastrado 76660 bytes; variante de 384 px 12056 bytes (84% menor).
- Biblioteca de criação, custos, originais e outputs ficam fora de public e excluídos do rastreamento de arquivos do build.
- Removidos somente caches temporários solar-mode-dev, solar-mode-release e solar-mode-review desta tarefa, após encerrar o servidor de revisão. Aproximadamente 151 MiB liberados. Build final preservado.
- Nenhuma dependência instalada.

## Verificações executadas

ESLint, TypeScript e build de produção aprovados. scripts/check-admin.mjs passou com bancos temporários, incluindo os novos campos e destaque 1, além de autenticação, CRUD, upload, checkout, estoque e isolamento.

Revisão HTTP: Home, coleção e produto com status 200, preço correto, tamanhos, prioridade, imagens e proteção da API administrativa; URL antiga verificada com redirecionamento para SOLAR MODE.

Revisão visual: Home, coleção, produto, galeria frente/costas, seleção M, inclusão e remoção da sacola de teste (R$ 149,90 e frete grátis), painel e salvamento. Nenhum pedido ou pagamento real criado. Console da página de produção sem erros capturados. Sem overflow horizontal na largura útil observada (785 px); o navegador limitou a tentativa de viewport móvel, portanto não se declara teste visual de celular real nem certificação WCAG/Core Web Vitals.

## Execução local

Build: .next/solar-mode-final. Servidor de produção local na porta 3000, iniciado em segundo plano. Não houve implantação em hospedagem externa nem abertura de túnel público. O servidor depende do processo e do computador ligados.

Backup dos bancos feito antes do cadastro e da atualização do drop. Informações de medidas em centímetros, estoque físico e prova de impressão permanecem dependentes do fornecedor/proprietário.
