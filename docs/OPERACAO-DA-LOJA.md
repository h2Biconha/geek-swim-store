# Operação GeekSwim

Atualização de 17/11/2026. Esta entrega mantém o catálogo e os preços existentes.

## Frete fixo

A tabela por UF continua em `data/shipping-rates.json`, aplicada no servidor pelo CEP do destinatário. Mantidos PAC/SEDEX, pacote padrão de até três itens e a origem de referência interna da Hotprint. O valor escolhido fica salvo no pedido e compõe o total Stripe; não é recalculado pelo custo posterior do fornecedor. Pedidos que excedem o pacote continuam exigindo cotação específica. O aviso público sobre produção, origem/CEP e embalagem foi removido por solicitação do responsável; a configuração interna foi preservada.

## Pedido e entrega

1. Confira o pedido no painel. Somente a confirmação Stripe autoriza tratá-lo como pago no fluxo de cartão.
2. Compre no painel Hotprint com os produtos, tamanhos, quantidades, endereço do destinatário e serviço do pedido. A loja não envia pedidos automaticamente ao fornecedor.
3. Marque **Em preparação** após encaminhar a compra ao fornecedor.
4. Após a confirmação de postagem, informe o código Correios (duas letras, nove números, duas letras) e confirme o envio. Sem código válido, a operação é recusada.
5. O rastreio e o link oficial ficam disponíveis em **Conta → Minhas Reservas & Pedidos**. A consulta dos eventos ocorre no site dos Correios; não há sincronização automática de rastreio.
6. Confirme a entrega antes de concluir. Reembolsos são tratados pelo atendimento e pelo provedor; mudar um estado não devolve dinheiro.

## E-mails

Recuperação de senha e avisos de pagamento confirmado, preparação, postagem e conclusão usam Resend. Os eventos ficam em fila persistente, separados do webhook externo, com chaves de idempotência, exclusão de concorrência e retentativas. Endereço completo, CPF e senha não entram no e-mail de pedido. O código de recuperação é criptografado na fila e só pode ser usado uma vez.

O responsável informou que ainda não possui serviço de e-mail. O envio real permanece desativado até configurar:

- Conta Resend e domínio/remetente verificado, com DNS solicitado pelo provedor.
- `RESEND_API_KEY`, `GEEK_SWIM_EMAIL_FROM` e `GEEK_SWIM_OPERATIONS_TOKEN`, somente nas variáveis privadas Netlify.
- `GEEK_SWIM_SITE_ORIGIN` com a origem HTTPS da loja, já configurada.

O processador Netlify roda a cada cinco minutos quando configurado. Não use remetente fictício ou domínio de teste para enviar a clientes. Depois da configuração, teste recebimento, recuperação completa e avisos antes de declarar envio ativo. Documentação: https://resend.com/docs/api-reference/emails/send-email . Não é necessário n8n para os e-mails.

## Identificação e políticas

Razão social e CNPJ foram fornecidos pelo responsável: HENRIQUE LOBATO GOMES SILVA - ME, 58.512.050/0001-38. Endereço público informado: Avenida Doutor Cardoso de Mello, Vila Olímpia, São Paulo/SP. O número, complemento e CEP comercial ainda não foram informados; não foram inventados ou substituídos por endereço de entrega. O contato usa o WhatsApp de atendimento já cadastrado na loja.

As políticas descrevem compra Stripe, frete fixo, acompanhamento, compartilhamento necessário à entrega e direitos de arrependimento/garantia. Fontes consultadas em 17/11/2026:

- CDC, especialmente arts. 26 e 49: https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm
- Comércio eletrônico: https://www2.camara.leg.br/legin/fed/decret/2013/decreto-7962-15-marco-2013-775557-publicacaooriginal-139266-pe.html
- LGPD: https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html

## Backup no Google Drive

Pasta privada aprovada: https://drive.google.com/drive/folders/1BsbqODIuv0tpKAsVe_5IHTxaycgmC6_q . Compartilhamento verificado: somente proprietário. Não alterar compartilhamento nem enviar arquivos abertos.

A automação **Backup diário da GeekSwim no Drive** está ativa no Codex, todos os dias às 09h (São Paulo), com notificações de falha. A execução é local: depende deste computador/Codex disponíveis, das credenciais privadas e da conexão Google Drive. Não é um agendamento independente em servidor.

O comando gera um dump consistente com TLS verificado, copia todas as mídias e verifica hashes. Empacota apenas o dump, manifesto e mídias, criptografa em AES-256-GCM e verifica a descriptografia antes de liberar upload. Não inclui `.env`, credenciais ou a chave. Os backups existentes são preservados, sem exclusão automática.

```powershell
$env:GEEK_SWIM_PG_BIN=(Resolve-Path '.store/persistence-2026-11-17/tools/pgsql/bin').Path
node --env-file=.env.cloud.local scripts/prepare-drive-backup.mjs
```

Leia `.store/drive-backups/latest.json` para obter arquivo, tamanho e SHA-256. Envie somente esse `.gsbackup` para a pasta privada, com a integração Google Drive, e confira os metadados. Registre a confirmação em `.store/drive-backups/last-upload.json`. Se houver falha, não declare backup concluído.

A chave fica em `.store/backup-encryption.key`, fora do Git e fora do pacote enviado. É necessária para recuperar a cópia; o responsável deve manter uma cópia privada dessa chave em local seguro separado. Não publique nem envie a chave junto com o backup.

Para recuperar em um ambiente autorizado com a chave disponível:

```powershell
node scripts/decrypt-drive-backup.mjs CAMINHO.gsbackup DESTINO_NOVO.tar.gz
# Extraia em pasta privada, depois:
node scripts/check-cloud-backup.mjs PASTA_EXTRAIDA
# Faça o ensaio em banco vazio e descartável; nunca sobre produção:
npm run backup:cloud:restore-check -- PASTA_EXTRAIDA
```

Primeira cópia de 17/11/2026: 24 tabelas e 27 mídias, criptografia e extração verificadas. A restauração PostgreSQL completa já foi ensaiada na etapa anterior; a verificação do arquivo cifrado desta entrega também foi executada.
