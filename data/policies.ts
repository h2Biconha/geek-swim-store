export const policySections = [
  {
    id: "reservas",
    label: "Reservas",
    title: "Uma escolha tranquila, do início à confirmação.",
    intro:
      "Revise as peças, os dados de entrega e o total antes de finalizar. O pagamento com cartão é processado pela Stripe e o andamento fica na sua conta.",
    blocks: [
      {
        title: "Cadastro e seleção",
        text: "Crie sua conta ou entre antes da primeira reserva. A sacola guarda peças e tamanhos enquanto você navega. Confira suas escolhas e seus dados na etapa de revisão.",
      },
      {
        title: "Valores e confirmação",
        text: "O checkout confere os preços e inclui o frete escolhido no total. Ao finalizar uma compra disponível, você é direcionado à Stripe para pagar com cartão. O pedido só aparece como pago após a confirmação do provedor. Se o pagamento ficar pendente, retome pela conta sem criar outra compra. Peças ou pedidos sob consulta precisam de atendimento antes do pagamento.",
      },
      {
        title: "Edições e disponibilidade",
        text: "SOLAR MODE é o Drop 01 da GEEK SWIM. A quantidade da tiragem ainda não foi divulgada. A linha Essenciais está em preparação. A equipe confirma a disponibilidade do tamanho e da cor escolhidos.",
      },
      {
        title: "Estoque e cancelamento",
        text: "Quando há estoque configurado, ele fica reservado por 30 minutos. Pedidos pendentes podem ser cancelados na conta; cancelamento e expiração liberam esse estoque. Um QR Pix estático não expira no banco: após o prazo, fale com a equipe antes de pagar. Se já pagou, não faça outro pagamento e peça a conferência. Cancelar no site não efetua reembolso bancário.",
      },
      {
        title: "Um presente com todo o cuidado",
        text: "Escolha uma peça no Guia de Presentes. Antes de enviar a reserva, revise sua seleção e o endereço de entrega.",
      },
    ],
  },
  {
    id: "entregas",
    label: "Entregas",
    title: "O cuidado também faz parte do caminho.",
    intro:
      "Informe o CEP do destinatário e escolha PAC ou SEDEX antes de pagar. A entrega segue para o endereço salvo naquele pedido.",
    blocks: [
      {
        title: "Consulta de endereço",
        text: "O site consulta cidade e estado pelo ViaCEP. Confira o CEP, o logradouro, o bairro, o número e o complemento. Você pode salvar um endereço principal e um endereço secundário para presentes na sua conta.",
      },
      {
        title: "Frete fixo",
        text: "A GeekSwim oferece frete fixo por estado para até três itens no pacote padrão. O CEP do destinatário define a tabela de PAC e SEDEX. O valor escolhido é incluído no checkout e salvo no pedido; diferenças no custo interno da postagem não alteram esse valor. Pedidos maiores precisam de cotação específica. Os prazos exibidos são referências e podem variar conforme a localidade. Consulte o atendimento para confirmar a previsão de entrega do seu pedido.",
      },
      {
        title: "Acompanhamento",
        text: "Na aba Minhas Reservas & Pedidos, acompanhe pagamento, preparação e envio. Após a postagem, a equipe cadastra o código de rastreio dos Correios na sua conta. A compra no parceiro de produção é realizada pela GeekSwim; você continua sendo atendido pela nossa loja. Se houver atraso ou problema, fale com a equipe informando o número do pedido.",
      },
      {
        title: "Recebimento",
        text: "Ao receber, confira a peça. Se houver divergência, entre em contato com a equipe informando a referência da reserva e descrevendo o ocorrido.",
      },
    ],
  },
  {
    id: "trocas",
    label: "Trocas & devoluções",
    title: "A orientação certa para a sua peça.",
    intro:
      "Fale com o atendimento e informe o número do pedido. Seus direitos legais de arrependimento e de solução de defeitos são preservados.",
    blocks: [
      {
        title: "Antes de reservar",
        text: "Use o Guia de Caimento e compare as medidas com uma roupa que já veste bem. Modelagens Boxy, Oversized e Tradicional têm proporções diferentes. A equipe confirma a tabela específica da peça.",
      },
      {
        title: "Como iniciar uma solicitação",
        text: "Informe a referência da reserva, a peça e o motivo da solicitação pelo atendimento. A equipe orienta os próximos passos, o endereço de envio e a documentação necessária ao caso.",
      },
      {
        title: "Arrependimento da compra online",
        text: "Você pode comunicar a desistência em até 7 dias corridos do recebimento. Não é necessário justificar. A devolução nesse caso não tem custo para o consumidor e inclui a restituição dos valores pagos, inclusive o frete. O atendimento fornecerá a orientação de devolução e solicitará o estorno ao meio de pagamento; a visualização do crédito depende da operadora.",
      },
      {
        title: "Defeito ou divergência",
        text: "Informe o problema pelo atendimento assim que identificado. A garantia legal é preservada: para produtos duráveis, o prazo para reclamar de vícios aparentes é de 90 dias; para vício oculto, conta da identificação do defeito. A equipe orientará a análise e a solução aplicável, sem transferir a responsabilidade ao parceiro de produção.",
      },
      {
        title: "Postagem e troca por preferência",
        text: "Solicite o endereço e as instruções antes de postar; não envie ao endereço do fornecedor por conta própria. Essa orientação não reduz seus direitos. Trocas por preferência fora do prazo de arrependimento dependem de disponibilidade e de condições informadas e aceitas no atendimento.",
      },
      {
        title: "Peças de presente",
        text: "Se o item foi um presente, a referência da reserva ajuda a localizar a solicitação original. Converse com a equipe para receber orientação sobre o caso.",
      },
    ],
  },
  {
    id: "privacidade",
    label: "Privacidade",
    title: "Transparência sobre os seus dados.",
    intro:
      "Esta página descreve os dados usados pela experiência atual da GEEK SWIM e onde eles ficam armazenados.",
    blocks: [
      {
        title: "Conta e reserva",
        text: "Nome, e-mail, WhatsApp, CPF e endereços compõem o cadastro salvo no servidor. As senhas são armazenadas como hash, não em texto aberto. As solicitações de reserva e as peças que você marca em Meu Acervo ficam vinculadas à conta. O acervo é uma organização pessoal informada por você, não uma comprovação de compra. Você pode editar seus dados e suas marcações em Minha Conta e solicitar ajuda à equipe.",
      },
      {
        title: "Acesso com Google ou Apple",
        text: "Quando disponível e escolhido por você, o acesso é autorizado diretamente no Google ou na Apple. A loja recebe um identificador da conta no provedor e, quando confirmados, nome e e-mail. A senha do Google ou da Apple não é recebida pela GEEK SWIM. CPF, WhatsApp e endereço são preenchidos na loja e não são enviados aos provedores por este fluxo. A conexão fica vinculada ao seu perfil; contas existentes não são unidas automaticamente apenas por terem o mesmo e-mail.",
      },
      {
        title: "Sessão e armazenamento no navegador",
        text: "O login usa um cookie HTTP-only com duração de até 30 dias, revogado ao sair. Sacola, CEP, favoritos e histórico local de atendimento são guardados neste navegador. Em dispositivo compartilhado, saia da conta ao terminar.",
      },
      {
        title: "Navegação e telemetria",
        text: "Eventos de uso, como páginas visitadas, cliques, filtros e seleção de tamanho, são registrados neste navegador, com limite dos últimos 1.000 eventos. Quando o conector de analytics estiver configurado, esses eventos também podem ser enviados ao serviço definido pela marca. CPF, senha e dados dos formulários não entram nessa telemetria.",
      },
      {
        title: "Produtos mais acessados",
        text: "Registramos visualizações de produtos com identificador técnico por até 24 horas. Os registros usam um pseudônimo renovado diariamente e são mantidos por até 90 dias para relatórios agregados. Recargas em 30 segundos são agrupadas. Essa métrica não registra seu nome, CPF ou endereço e não equivale a pessoas únicas. Você pode desativar as métricas opcionais abaixo; DNT e GPC do navegador também são respeitados para acessos a produtos.",
      },
      {
        title: "Nova e serviços externos",
        text: "A Nova responde com informações da loja. Quando a integração OpenAI está ativada, a pergunta pode ser processada pela API OpenAI para identificar o assunto. Sem essa integração, o site usa a base local de respostas. Não envie senhas, CPF ou dados privados na conversa. A consulta de endereço usa ViaCEP; reservas seguem para o WhatsApp somente após sua ação.",
      },
      {
        title: "Pagamento e entrega",
        text: "A Stripe processa os dados de cartão em seu ambiente; a GeekSwim guarda as referências e os estados do pagamento, sem armazenar o número completo do cartão. Para executar o pedido, os dados de destinatário e entrega necessários são compartilhados com o parceiro Hotprint e os Correios. Quando o serviço de e-mail estiver configurado, nome, e-mail e informações necessárias aos avisos transacionais serão processados pelo provedor de envio. O banco e as mídias usam Supabase; backups privados podem ser mantidos no Google Drive.",
      },
      {
        title: "Finalidade, conservação e direitos",
        text: "Usamos os dados necessários para cadastro, execução da compra, entrega, segurança e obrigações legais. Você pode solicitar acesso, correção, informações sobre compartilhamento e eliminação quando aplicável, pelo atendimento. Registros sujeitos a obrigação legal ou necessários ao exercício de direitos podem ser conservados pelo período correspondente. Pedidos de exclusão são analisados considerando essas obrigações.",
      },
      {
        title: "Atualização e contato",
        text: "Edite nome, contato e endereços na sua conta. Para dúvidas ou solicitações sobre dados pessoais, use o atendimento da GeekSwim, responsável pelo cadastro e pelo pedido.",
      },
    ],
  },
] as const;
export type PolicySection = (typeof policySections)[number]["id"];
