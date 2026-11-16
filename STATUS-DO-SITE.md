# Estado atual da GEEK SWIM

Atualização: 16/11/2026 (São Paulo).

Loja publicada em geekswim-store.netlify.app, com produção pública na Netlify e banco/imagens persistentes no Supabase. Prévias privadas e painel administrativo com login. Conferência externa aprovada: 22 páginas, 27 imagens, preços dos seis produtos, login administrativo e rascunhos privados. Relatório: output/infraestrutura/publicacao.json.

## Catálogo
- 19 cadastros preservados no painel: seis publicados na loja online e 13 rascunhos em desenvolvimento.
- SOLAR MODE, Drop 01: Oversized Summer Break R$149,90; Babylook Kawaii Heat R$129,90; Short Praia R$109,90; Óculos Ácqua Polo SM R$99,90/unidade; Chinelo Nuvem Miami Flow R$149,90/par; Cropped Street Vice City R$89,90.
- Estoque sob consulta, sem quantidades inventadas. Cropped branco/preto P/M/G. Chinelo quatro cores e seis numerações.
- Preço experimental de R$0,01 removido da proposta Heavy Boxy. Propostas sem preço/fotos saíram da vitrine e permanecem como rascunhos.
- Descrições, acabamento, medidas e respostas de coleção da Nova revisados.
- 27 imagens inspecionadas; modelo como primeira foto.

## Implementado
Catálogo administrável, busca, filtros, favoritos, sacola, checkout de reservas, conta e acervo. Login e sessões separadas por perfil. Controle de reservas e estados de pedido. Pix com conferência manual. Guia de medidas específico onde há fonte confirmada. Backup local e testes isolados.

## Antes do lançamento
- WhatsApp comercial configurado: +55 32 99967-3451.
- Confirmar amostras, medidas, estoques e personalização colorida do chinelo com o fornecedor.
- Definir frete, produção/expedição, trocas e atendimento.
- Supabase e Netlify implantados, com HTTPS e migração conferida. Integração Stripe implementada e homologada parcialmente em modo de teste, com chave e webhook de teste configurados como segredos exclusivos de produção. Vendas reais aguardam ativação cadastral/bancária da conta e testes de cartão. n8n pendente. O checkout recebe solicitações/reservas, sem cobrança online. Estado detalhado em docs/PAGAMENTOS-STRIPE.md.
- Não confundir diferença venda-custo com lucro líquido. Atenção especial à margem do short.
- Antes de ativar cobranças, configurar e testar o provedor de pagamentos. Credencial administrativa online no arquivo privado .store/admin-access-cloud.txt.

## Verificação desta revisão
Compilação, lint e oito suítes isoladas passaram. Verificação final: 22 páginas, 27 imagens, cabeçalhos e caminhos privados. Treze rascunhos ausentes da vitrine e sem página de compra. Nova sem contagens antigas. Catálogo sem overflow horizontal em 1281px e392px.

Relatório completo: [revisão do catálogo](output/revisao-catalogo-2026-11-15/RELATORIO.md). Histórico antes/depois na mesma pasta. O dossiê da Área de Trabalho não é atualizado automaticamente.
