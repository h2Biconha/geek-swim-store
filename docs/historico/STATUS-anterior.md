# GEEK SWIM — situação do site

## Repaginação geral

- Margens, largura de conteúdo, títulos e espaçamentos consistentes entre as páginas.
- Navegação direta no desktop com página ativa; menu lateral simplificado no celular.
- Home editorial: dois caminhos no hero, quatro portais, três produtos, história, ritual, Essenciais e teaser do Drop 02.
- Vitrines sem cabeçalhos gigantes repetidos, filtros alinhados e cards consistentes.
- Produto com tamanhos sempre abertos, sacola e frete próximos; informações separadas abaixo da galeria.
- Rodapé compartilhado: chamada da coleção, marca, navegação, políticas e kit incluso.
- Telas próprias de carregamento, erro com nova tentativa e página não encontrada.

## Funcionalidades implementadas

- Identidade vetorial GEEK SWIM, versões claras, escuras e monocromáticas e favicon.
- 16 produtos: 10 do Drop 01 Verão & Natal Brasil e 6 Essenciais, com acabamento e storytelling.
- Páginas independentes: início, duas coleções, três departamentos, presentes, história, unboxing, atendimento, conta, políticas e 16 produtos.
- Breadcrumbs, busca, filtros de categoria/acabamento e presentes por perfil.
- Galeria com cinco estudos ilustrativos, favoritos e recomendações relacionadas.
- Sacola persistida no navegador com tamanho, quantidade, dedicatória e revisão.
- Cadastro/login obrigatório para reservar; hash de senha, sessão HTTP-only, perfil, endereços e reservas no SQLite do servidor.
- Histórico de solicitações na conta; não representa pedido pago ou confirmação de produção.
- Reserva assistida pelo WhatsApp com resumo; envio final feito pelo cliente.
- Consulta real de endereço por ViaCEP; prazos de transporte indicados como simulação.
- Nova restrita ao conteúdo da loja, com bloqueio de comandos/assuntos externos e base local funcional sem chave.
- Integração opcional OpenAI no servidor, pendente de credencial para uso real do modelo.
- Políticas organizadas: reservas, entregas, trocas e privacidade.
- Eventos de navegação/interação sem conteúdo de formulários, monitor local e opção de webhook.

## Pendências para lançamento comercial

1. Trocar o WhatsApp placeholder `5511999999999` pelo número oficial.
2. Fornecer fotos oficiais: as imagens atuais são estudos ilustrativos.
3. Confirmar estoque, cores, composição e medidas por peça. Preços seguem ocultos conforme solicitado.
4. Definir condições comerciais e revisar políticas com os dados oficiais da empresa. Os textos atuais descrevem a operação existente.
5. Configurar hospedagem, domínio, HTTPS, banco persistente e backups.
6. Configurar `OPENAI_API_KEY` se desejar classificação por IA. A conta pessoal ChatGPT não conecta automaticamente.
7. Integrar cotação e rastreamento reais: ViaCEP consulta apenas endereço.
8. Para venda direta: integrar pagamento, estoque, gestão de pedidos e notificações. O fluxo atual é reserva assistida.
9. Configurar e-mail e recuperação de senha para operação pública.
10. Fornecer catálogo infantil e próximos drops quando existirem; o site informa que estão em desenvolvimento.

Essas pendências exigem dados comerciais, credenciais ou decisões de operação; não são simuladas como integrações prontas.

## Revisão responsiva mais recente

- Home reconstruída: composição separada entre texto e peça, sem sobreposição; navegação editorial com cards e três destaques.
- Nova escala tipográfica e controles de toque; ajustes para celular, tablet, desktop e monitores amplos.
- Cards mais limpos, com acabamento detalhado na página da peça.
- Sacola simplificada: dedicatória, entrega e sugestões recolhidas, deixando a ação de continuar visível mais cedo.
- Rodapé escuro com contraste e navegação recolhível em celular.
- Remoção dos pop-ups automáticos que interrompiam a navegação.
- Foco de teclado evidente, respeito à preferência de movimento reduzido, campos com tamanho adequado para evitar zoom automático no celular.
- 130 verificações de layout em 13 rotas; larguras úteis observadas entre 319 e 2086 px. Regras para telas maiores implementadas; TV física e controle remoto não validados.

## Cadastro e álbum de coleções

- Cadastro em 3 etapas com erros por campo, retorno sem perder dados, CEP assistido, mostrar/ocultar senha, revisão e boas-vindas.
- Aba Meu Acervo: 10 exclusivas do Drop 01 em formato de álbum, progresso, peças que faltam e coleção completa. Essenciais separados por serem linha contínua.
- Posse declarada pelo cliente, salva no servidor; reservas não são tratadas como compra ou posse.
- Marcar/remover peças funciona entre sessões; editar dados pessoais preserva o acervo. API protegida por autenticação e origem, com validação de produtos.
- Aviso de exclusividade por tempo limitado sem inventar uma data de encerramento. Drop 02 permanece em desenvolvimento.

## Acesso Google / Apple

- Botões de acesso social no cadastro e login; conexão de provedores em Meus Dados.
- Cadastro complementar sem senha local no primeiro acesso social.
- Identidades vinculadas à mesma conta, preservando acervo e reservas; sem fusão automática por e-mail.
- Fluxos OAuth, callbacks, validação criptográfica, state/nonce, PKCE Google e sessão HTTP-only implementados.
- Falta ativar com credenciais oficiais Google Cloud e Apple Developer. Apple também exige domínio HTTPS. Sem essas configurações, os botões não iniciam login e não simulam autenticação.
