# Administração GeekSwim

Implementado e validado em 14/11/2026.

## Acesso

Abra `/admin` no mesmo domínio da loja. Não há link no menu público e a página solicita que mecanismos de busca não a indexem. A proteção real é a autenticação e autorização no servidor, aplicada também a cada API.

A conta administrativa provisionada usa `henrique.lobatog@gmail.com`. A senha inicial foi gerada aleatoriamente e está somente em `.store/admin-access.txt`, arquivo privado e ignorado pelo Git. Entre e use **Trocar senha**. Não publique esse arquivo nem a pasta `.store`.

O login administrativo é separado das contas dos clientes: cadastrar uma conta pública com o mesmo e-mail não concede acesso. Senhas são armazenadas com scrypt; sessões de oito horas usam tokens opacos, cookies HttpOnly e SameSite Strict. Em HTTPS o cookie é Secure. Há limitação de tentativas e verificação de origem nas operações de escrita.

Código de interface enviado ao navegador pode ser inspecionado. Credenciais, hashes, sessões e permissão de escrita permanecem no servidor; esconder uma URL não substitui essa proteção.

## Produtos

1. Use **Novo produto** e preencha nome, endereço, descrição, coleção, categoria, público e tamanhos.
2. Informe preço em reais e estoque total. Campos vazios representam preço sob consulta e disponibilidade a confirmar. Estoque zero impede novas reservas.
3. Envie até seis imagens JPEG, PNG ou WebP, com até 5 MB cada. A primeira será a capa. O servidor valida e converte as imagens para WebP com lado máximo de 1800 pixels.
4. Salve como rascunho para preparar o conteúdo ou selecione **Publicado** para aparecer na loja, busca e páginas de produto.
5. Edite o produto para alterar preço, estoque, imagens e demais campos. Edições simultâneas recebem aviso de conflito.
6. **Excluir da loja** arquiva o item e o remove das vitrines. No filtro **Excluídos**, use **Editar / recuperar**, selecione **Publicado** e salve para recuperá-lo.

O catálogo inicial contém as 16 peças existentes. Alterações invalidam o cache da loja. Reservas registram o preço do servidor, sem confiar no preço enviado pelo navegador.

## Persistência e implantação

- `.store/catalog.sqlite`: catálogo, administradores, sessões e auditoria de alterações.
- `.store/uploads/`: fotos dos produtos.
- `.store/geek-swim.sqlite`: contas e reservas existentes.
- `.store/admin-access.txt`: acesso inicial privado; pode ser removido depois de guardar a senha e trocá-la.

O ambiente exige Node.js 22.13 ou superior e armazenamento persistente com permissão de escrita. Para hospedagem com disco efêmero, configure um volume persistente antes de usar o painel. Faça backup consistente dos bancos SQLite e das imagens. Não sirva `.store` como diretório público. Os caminhos podem ser definidos pelas variáveis documentadas em `.env.example`.

Para provisionar outra instalação: `npm run admin:provision -- --email SEU_EMAIL`. Repetir o comando para uma conta existente preserva sua senha. O processo é local ao servidor, sem cadastro administrativo público.

O estoque é total por produto, sem controle por tamanho ou baixa automática por reserva. A loja mantém o fluxo de reserva assistida existente, sem checkout de pagamento. Não há recuperação de senha administrativa por e-mail ou MFA nesta entrega.

## Dedicatórias

A dedicatória para presentes foi removida do guia, sacola, WhatsApp e exibição do histórico. Novas reservas ignoram esse campo; registros históricos no banco foram preservados.

## Validação

Build de produção, ESLint e TypeScript aprovados. Os scripts `check-admin`, `check-auth`, `check-social`, `check-nova` e `check-oidc` foram executados. O teste administrativo usa banco e imagens temporários e cobre isolamento de clientes, login, origem, limites de entrada, CRUD, publicação, preço, estoque, upload, conflitos, exclusão/recuperação, troca de senha e persistência após reinício.

Execute os testes de integração sequencialmente quando compartilharem o mesmo diretório de build/cache Next.js. O teste administrativo usa `.next/admin-catalog` por padrão; configure `ADMIN_TEST_BUILD_DIR` para outro build.

O painel também foi verificado no navegador em desktop e celular, incluindo envio de foto e alterações refletidas na página pública. Testes de OAuth são locais, sem autenticar contas reais nos provedores.
