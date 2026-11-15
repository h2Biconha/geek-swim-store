# GEEK SWIM — auditoria de experiência e interações

## Diagnóstico antes desta intervenção

O projeto usa Next.js 16.4.6 App Router, React 19.3, TypeScript, Tailwind 4, CSS nativo, lucide-react e jose para autenticação social. Não há biblioteca de animação. A identidade é marfim #F7F5F0, tinta #111111 e laranja #FF4D00, com Space Grotesk e Plus Jakarta Sans locais. A apresentação responsiva está em responsive.css, o cadastro em account.css e os componentes mais antigos em globals.css.

As páginas já são independentes, o catálogo tem 16 peças, a conta tem cadastro em etapas e acervo, e os controles principais já têm tamanhos adequados ao toque. Essas bases devem ser preservadas. Não há justificativa para outra troca indiscriminada do layout ou para instalar uma biblioteca de motion.

Problemas concretos encontrados na leitura dos componentes:

1. A imagem e o título de um mesmo card são dois links consecutivos para o mesmo destino; o restante do card não responde ao clique.
2. A busca usa autofocus antes de o dialog abrir, podendo acabar com o foco no botão de fechar. A área vazia dentro do próprio dialog também é tratada como backdrop e fecha o painel indevidamente.
3. Os dialogs somem abruptamente; estados de entrada e saída e seus tempos não são padronizados.
4. As abas da conta têm semântica tablist/tab, mas não implementam setas, Home/End ou um único ponto de entrada por Tab.
5. Não existe ação direta para limpar os filtros. No Guia de Presentes, Todos os presentes reseta categoria mas mantém o acabamento anterior.
6. O tamanho selecionado só tem mensagem para leitor de tela; pode receber uma confirmação visual curta com espaço reservado.
7. Galeria, favoritos, estados de erro/sucesso e skeletons têm respostas visuais inconsistentes. Há oportunidade de feedback discreto, sem animação contínua na campanha.
8. O telefone do cadastro limita a normalização a 13 dígitos, embora o servidor aceite até 15. Deve aceitar os formatos válidos já previstos, preservando a máscara brasileira.

## Avaliação individual dos 20 princípios

| # | Princípio | Decisão / prioridade | Aplicação, benefício e limite |
|---|---|---|---|
| 1 | Squash & Stretch | Não aplicar | Deformar peças, logotipo e cards prejudicaria a percepção de precisão. Sem elasticidade ou bounce decorativo. |
| 2 | Anticipation Wind-up | Parcial / P2 | Resposta curta ao pressionar botões, antes da mudança de estado. Não atrasar navegação ou requisições. |
| 3 | Staging the Focus | Aplicar / P1 | Foco visível no card inteiro, busca pronta para digitar, tamanho selecionado claro. Evitar distrações na campanha. |
| 4 | Pose to Pose | Aplicar / P2 | Dialogs com estados aberto/fechando e keyframes definidos. Sem animar altura ou posição do conteúdo da página. |
| 5 | Follow Through | Parcial / P2 | Conteúdo e backdrop concluem o fechamento juntos. Sem overshoot ou movimento residual longo. |
| 6 | Slow In & Slow Out | Aplicar / P2 | Curvas de easing compartilhadas para transições curtas de opacity/transform. |
| 7 | Moving in Arcs | Não aplicar | Não há movimento espacial necessário à tarefa. Órbitas, trajetórias de itens voando e parallax só adicionariam distração. |
| 8 | Secondary Action | Parcial / P2 | Pequeno deslocamento da seta e resposta do coração ao favoritar. O conteúdo continua sendo a ação principal. |
| 9 | Snappy Timing | Aplicar / P1 | Resposta de pressão imediata; transições curtas. Nunca esperar animação para filtrar, salvar ou iniciar uma chamada. |
| 10 | Exaggerated Feedback | Parcial / P1 | Erro, sucesso e seleção reconhecíveis por texto/ícone além da cor. Sem sacudir formulários ou exagerar alertas. |
| 11 | Solid Drawing in 3D | Parcial / P2 | Sombra leve para separar dialog e fundo. Sem tilt de cards, perspectiva ou efeitos dependentes de mouse. |
| 12 | Overall Appeal | Aplicar / P1 | Tokens de interação, foco, bordas e estados consistentes, mantendo a identidade e o grid atual. |
| 13 | Fitts's Law | Aplicar / P1 | Um link para todo o card, controles de galeria e utilidades mais fáceis de atingir. |
| 14 | Bigger Hit Areas | Aplicar / P1 | Preservar botões principais de 44–50 px e ampliar controles pequenos específicos. Não aumentar áreas decorativas desnecessariamente. |
| 15 | Hick's Law | Aplicar / P1 | Limpar filtros em um passo e manter a escolha de presentes coerente. Não remover destinos importantes do catálogo. |
| 16 | Miller's Law | Parcial / P1 | Preservar cadastro em etapas e detalhes recolhíveis. Melhorar agrupamento de estados sem impor um número arbitrário de opções. |
| 17 | Doherty Threshold | Aplicar / P1 | Filtros e seleção continuam instantâneos; skeleton e feedback não bloqueiam ações. Não afirmar tempo de resposta de rede não medido. |
| 18 | Postel's Law | Parcial / P1 | Entrada de telefone aceita formatos previstos pelo servidor; busca já tolera acentos e espaços. Validação de CPF, senha e autenticação não é afrouxada. |
| 19 | Jakob's Law | Aplicar / P1 | Dialog nativo com Escape, foco restaurado, backdrop correto e abas com navegação de teclado convencional. |
| 20 | Frequency of Use | Aplicar / P1 | Buscar, abrir uma peça e limpar filtros exigem menos precisão e menos passos. Não acrescentar barras flutuantes redundantes. |

## Critérios de implementação

- CSS nativo; nenhuma nova dependência de motion.
- Usar opacity e transform, sem animação de layout ou loops decorativos permanentes.
- prefers-reduced-motion elimina animação e espera de fechamento.
- Feedback textual e foco de teclado continuam utilizáveis sem movimento.
- Manter cadastro, álbum, reservas, autenticação e links das páginas.
- Google/Apple permanecem dependentes das credenciais oficiais; não simular login ativo.

## Validação

Os resultados efetivamente executados serão registrados ao concluir a implementação. Não foi realizada certificação WCAG, teste em TV física ou medição Lighthouse/Core Web Vitals nesta auditoria inicial.
