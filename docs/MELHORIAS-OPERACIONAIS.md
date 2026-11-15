# Segurança, pedidos e métricas — 14/11/2026

Fotos, preços e quantidades reais de estoque foram preservados para cadastro posterior pelo proprietário.

## Senhas

- Cliente: **Minha conta → Segurança → Trocar minha senha**. Exige senha atual, nova senha de 12–128 caracteres e confirmação. Verificação no servidor, limite de tentativas, scrypt e invalidação de todas as sessões. Depois, apresenta login com aviso de sucesso. Contas exclusivamente sociais continuam gerenciando senha no provedor.
- Administrador: **Trocar senha** no topo do painel. Mesmos limites de senha, confirmação, limite de tentativas e revogação das sessões. Atualizações concorrentes não sobrescrevem uma alteração já concluída.
- A senha administrativa existente não foi alterada silenciosamente. A decisão anterior de manter senha fraca permanece uma limitação até o proprietário usar essa opção.
- Recuperação por e-mail e autenticação em duas etapas não foram implementadas nesta entrega. Não há serviço de envio de e-mail configurado.

## Produtos mais acessados

No painel, atalho **Produtos mais vistos → Atualizar relatório**, com períodos de 7, 30 e 90 dias. Os números começam na ativação e não importam o antigo histórico local de debug dos navegadores.

O servidor aceita apenas produtos publicados. A contagem usa um identificador técnico em cookie HttpOnly de validade de 24h, pseudônimo diário HMAC e agrupamento por produto/navegador em janelas de 30 segundos. O relatório mostra visualizações aproximadas, não pessoas únicas, compradores ou prova de interesse humano. Não foi implementida detecção completa de bots ou atribuição de conversão.

Acessos autenticados como administrador e sinais DNT/GPC são excluídos. É possível desativar métricas opcionais em **Políticas → Privacidade**. O registro não recebe dados de formulários, CPF, endereço, e-mail ou nome. Dados antigos são removidos nos acessos e no backup diário, com janela de 90 datas UTC. Não existe painel público de métricas.

## Pedido e estoque

- O checkout usa uma chave de idempotência vinculada à conta. Retentativas da mesma operação retornam o pedido anterior em vez de criar duplicatas. O navegador guarda apenas identificador, chave aleatória e hash da seleção/endereço, sem gravar o endereço nessa preferência.
- Quando um produto tem estoque numérico, a quantidade disponível é reservada na criação do pedido. A reserva dura 30 minutos. Estoque não configurado continua sob consulta; não se inventam quantidades.
- Pedido pendente pode ser cancelado pelo próprio cliente ou pelo administrador. O estoque é liberado uma única vez. Reservas expiradas são processadas quando a aplicação atende consultas do catálogo, conta, pagamento e administração; não dependem de a aba do cliente permanecer aberta.
- O painel permite conferir o Pix no banco e marcar **Pagamento confirmado**, depois **Em preparação → Enviado → Concluído**. Cada mudança registra administrador e horário. A API exige confirmação explícita de conferência para marcar como pago.
- Confirmar um pagamento após expiração/cancelamento tenta reservar as unidades novamente. Sem estoque ou produto disponível, a operação é recusada; a equipe deve tratar atendimento/reembolso fora do site. Cancelamento no site não faz devolução bancária.
- O cliente vê estados reais na conta e pode atualizar o histórico. A tela de Pix verifica o estado enquanto aberta e substitui o QR por confirmação após atualização administrativa.
- O QR Pix continua estático: não expira nem é bloqueado pelo banco. A interface alerta para não pagar depois do prazo sem contato. Não foi instalada API bancária, cobrança de cartão, reembolso automático ou WhatsApp automático.

O catálogo de estoque e os pedidos usam arquivos SQLite separados, anexados à mesma conexão para as transações de aplicação. Foram testados concorrência, rollback, cancelamento e expiração. Isso não é certificação contra queda de energia/corrupção de disco; há backups consistentes e a implantação continua sendo de uma única máquina.

## Experiência e privacidade

Checkout mais compacto, cabeçalho simplificado, links de ajuda/políticas e retirada do widget flutuante nessa etapa. Categorias sem produtos não são anunciadas nos menus/portais. Preços/disponibilidade de cards são sincronizados com o catálogo público, incluindo estoque liberado. Capturas técnicas antes presentes em `public/previews` foram arquivadas em `.react-bits-backup`, fora do site e do pacote de arquivos rastreados para produção.

## Backups

- Comando manual: `npm run backup`.
- Verificação: `npm run backup:check -- CAMINHO_DA_PASTA`.
- Destino privado: `.store/backups/DATA_UTC/`, com bancos, imagens, configuração Pix e manifesto de tamanhos/hashes SHA-256. SQLite integrity_check e abertura de cópia restaurada foram testados.
- Tarefa Windows **GeekSwim-Backup**, diária às **03h**, execução escondida e sem privilégios administrativos. Teste da tarefa retornou código 0. Requer a sessão do usuário disponível; execução atrasada é permitida quando possível. Log em `.store/backup.log`.
- Backups ficam no mesmo computador e não substituem cópia externa/off-site. Não há remoção automática de backups antigos; monitorar espaço. Configurações de provedores e arquivos de ambiente não são copiados por esse script e devem ser guardados separadamente com segurança.
- Antes de hospedar publicamente, configurar HTTPS, origem do domínio, proxy/WAF, armazenamento estável fora da sincronização ativa do OneDrive e monitoramento externo. Essas dependências externas não foram ativadas nesta entrega.

## Validação

Endpoint /api/health disponível para verificar aplicação e leitura dos dois bancos, sem expor dados internos. Monitoramento externo não foi contratado ou ativado.

Build de produção, ESLint e TypeScript; scripts check-admin, check-auth, check-social, check-nova, check-oidc, check-pix e check-cart. O teste administrativo cobre senhas, analytics/opt-out, idempotência, concorrência e reserva de estoque, expiração, cancelamento, pagamento tardio, transições e isolamento entre contas. Testes usam bancos e imagens temporários e não fazem pagamentos.
