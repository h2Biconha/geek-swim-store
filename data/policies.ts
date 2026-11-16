export const policySections = [
  {
    id: "reservas",
    label: "Reservas",
    title: "Uma escolha tranquila, do início à confirmação.",
    intro: "A GEEK SWIM trabalha com reserva assistida. Você revisa sua seleção antes de confirmar o pedido com a equipe.",
    blocks: [
      { title: "Cadastro e seleção", text: "Crie sua conta ou entre antes da primeira reserva. A sacola guarda peças e tamanhos enquanto você navega. Confira suas escolhas e seus dados na etapa de revisão." },
      { title: "Valores e confirmação", text: "Os preços disponíveis são exibidos na vitrine. Quando constar Sob consulta, confirme o valor com a equipe. A solicitação salva na conta ainda não significa pedido confirmado ou pagamento realizado. Disponibilidade, forma de pagamento, frete e prazo são apresentados antes da confirmação." },
      { title: "Edições e disponibilidade", text: "SOLAR MODE é o Drop 01 da GEEK SWIM. A quantidade da tiragem ainda não foi divulgada. A linha Essenciais está em preparação. A equipe confirma a disponibilidade do tamanho e da cor escolhidos." },
      { title: "Estoque e cancelamento", text: "Quando há estoque configurado, ele fica reservado por 30 minutos. Pedidos pendentes podem ser cancelados na conta; cancelamento e expiração liberam esse estoque. Um QR Pix estático não expira no banco: após o prazo, fale com a equipe antes de pagar. Se já pagou, não faça outro pagamento e peça a conferência. Cancelar no site não efetua reembolso bancário." },
      { title: "Um presente com todo o cuidado", text: "Escolha uma peça no Guia de Presentes. Antes de enviar a reserva, revise sua seleção e o endereço de entrega." },
    ],
  },
  {
    id: "entregas",
    label: "Entregas",
    title: "O cuidado também faz parte do caminho.",
    intro: "A consulta de CEP ajuda a conferir o destino. Confira o frete no checkout; o prazo real é informado pela equipe.",
    blocks: [
      { title: "Consulta de endereço", text: "O site consulta cidade e estado pelo ViaCEP. Confira o CEP, o logradouro, o bairro, o número e o complemento. Você pode salvar um endereço principal e um endereço secundário para presentes na sua conta." },
      { title: "Frete e prazos", text: "A produção leva de 5 a 8 dias úteis, mais o transporte. Os envios partem de São Paulo, CEP 08150-000. A GeekSwim oferece frete fixo por estado para até três itens no pacote padrão, com opções PAC e SEDEX baseadas em cotações de referência da Hotprint. O CEP informado define o estado e o valor da tabela. Não há taxa extra de embalagem. Os prazos de transporte são referências das amostras e podem variar conforme a localidade; a equipe confirma o prazo efetivo antes do pagamento. Pedidos maiores precisam de cotação específica. Diferenças no custo interno da postagem não alteram o frete fixo já escolhido e salvo no pedido." },
      { title: "Acompanhar sua reserva", text: "As solicitações preparadas ficam na aba Minhas Reservas & Pedidos. Os estados de pagamento, preparação e envio são atualizados pela equipe e aparecem na conta. Para uma informação específica, tenha em mãos a referência da reserva." },
      { title: "Recebimento", text: "Ao receber, confira a peça. Se houver divergência, entre em contato com a equipe informando a referência da reserva e descrevendo o ocorrido." },
    ],
  },
  {
    id: "trocas",
    label: "Trocas & devoluções",
    title: "A orientação certa para a sua peça.",
    intro: "Para solicitar uma troca ou devolução, fale com a equipe e informe a referência da reserva. As instruções específicas serão apresentadas no atendimento.",
    blocks: [
      { title: "Antes de reservar", text: "Use o Guia de Caimento e compare as medidas com uma roupa que já veste bem. Modelagens Boxy, Oversized e Tradicional têm proporções diferentes. A equipe confirma a tabela específica da peça." },
      { title: "Como iniciar uma solicitação", text: "Informe a referência da reserva, a peça e o motivo da solicitação pelo atendimento. A equipe orienta os próximos passos, o endereço de envio e a documentação necessária ao caso." },
      { title: "Não envie sem orientação", text: "Aguarde as instruções de atendimento antes de postar uma peça. Esta página não define prazos, custos de postagem ou condições comerciais adicionais que ainda não foram publicados pela marca." },
      { title: "Peças de presente", text: "Se o item foi um presente, a referência da reserva ajuda a localizar a solicitação original. Converse com a equipe para receber orientação sobre o caso." },
    ],
  },
  {
    id: "privacidade",
    label: "Privacidade",
    title: "Transparência sobre os seus dados.",
    intro: "Esta página descreve os dados usados pela experiência atual da GEEK SWIM e onde eles ficam armazenados.",
    blocks: [
      { title: "Conta e reserva", text: "Nome, e-mail, WhatsApp, CPF e endereços compõem o cadastro salvo no servidor. As senhas são armazenadas como hash, não em texto aberto. As solicitações de reserva e as peças que você marca em Meu Acervo ficam vinculadas à conta. O acervo é uma organização pessoal informada por você, não uma comprovação de compra. Você pode editar seus dados e suas marcações em Minha Conta e solicitar ajuda à equipe." },
      { title: "Acesso com Google ou Apple", text: "Quando disponível e escolhido por você, o acesso é autorizado diretamente no Google ou na Apple. A loja recebe um identificador da conta no provedor e, quando confirmados, nome e e-mail. A senha do Google ou da Apple não é recebida pela GEEK SWIM. CPF, WhatsApp e endereço são preenchidos na loja e não são enviados aos provedores por este fluxo. A conexão fica vinculada ao seu perfil; contas existentes não são unidas automaticamente apenas por terem o mesmo e-mail." },
      { title: "Sessão e armazenamento no navegador", text: "O login usa um cookie HTTP-only com duração de até 30 dias, revogado ao sair. Sacola, CEP, favoritos e histórico local de atendimento são guardados neste navegador. Em dispositivo compartilhado, saia da conta ao terminar." },
      { title: "Navegação e telemetria", text: "Eventos de uso, como páginas visitadas, cliques, filtros e seleção de tamanho, são registrados neste navegador, com limite dos últimos 1.000 eventos. Quando o conector de analytics estiver configurado, esses eventos também podem ser enviados ao serviço definido pela marca. CPF, senha e dados dos formulários não entram nessa telemetria." },
      { title: "Produtos mais acessados", text: "Registramos visualizações de produtos com identificador técnico por até 24 horas. Os registros usam um pseudônimo renovado diariamente e são mantidos por até 90 dias para relatórios agregados. Recargas em 30 segundos são agrupadas. Essa métrica não registra seu nome, CPF ou endereço e não equivale a pessoas únicas. Você pode desativar as métricas opcionais abaixo; DNT e GPC do navegador também são respeitados para acessos a produtos." },
      { title: "Nova e serviços externos", text: "A Nova responde com informações da loja. Quando a integração OpenAI está ativada, a pergunta pode ser processada pela API OpenAI para identificar o assunto. Sem essa integração, o site usa a base local de respostas. Não envie senhas, CPF ou dados privados na conversa. A consulta de endereço usa ViaCEP; reservas seguem para o WhatsApp somente após sua ação." },
      { title: "Atualização e contato", text: "Edite nome, contato e endereços na sua conta. Para dúvidas sobre os dados ou uma solicitação de exclusão, entre em contato com a equipe da GEEK SWIM pelo atendimento." },
    ],
  },
] as const;
export type PolicySection = typeof policySections[number]["id"];
