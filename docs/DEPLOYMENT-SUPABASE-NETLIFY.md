# Publicação GeekSwim — Supabase e Netlify
Atualizado em 16/11/2026 (São Paulo).

## Estado técnico
- Banco Supabase: projeto geekswim-store, região São Paulo, referência akwckkwxtscroqvoilak.
- Schema privado geekswim: 19 produtos (6 ativos e 13 rascunhos), contas, hashes de senha e pedidos preservados. Sessões não migradas.
- Conexão PostgreSQL por pooler com validação do certificado oficial. Driver assíncrono, transações no mesmo cliente e trava de transação para alterações de estoque.
- Imagens: 27 arquivos conferidos por SHA-256 no bucket privado geekswim-media. A aplicação fornece as imagens pela rota /media; a chave de serviço fica no servidor.
- Hospedagem escolhida: Netlify Free, em lugar da Vercel Hobby, por preferência do proprietário por hospedagem gratuita com uso comercial permitido.
- Repositório privado: h2Biconha/geek-swim-store; branch de produção codex/supabase-netlify.
- Projeto Netlify: geekswim-store, id c10abd22-d0c8-406c-a3e5-ae9cf0a4d73c. Endereço configurado geekswim-store.netlify.app.
- Primeira implantação compilou, mas foi bloqueada pelo classificador de segredos: opções não confidenciais foram importadas como secretas. Corrigidas somente as quatro opções aprovadas pelo proprietário. Verificação de segredos permanece ativa.
- Produção pública e prévias privadas, conforme autorização específica. Conferência externa aprovada e registrada em output/infraestrutura/publicacao.json.

## Operação nesta etapa
O proprietário autorizou a ativação de pagamentos por cartão via Stripe. O contexto de produção está configurado para Stripe; os demais contextos permanecem em reservation. A implantação e a entrega de eventos de produção devem ser verificadas antes de declarar a operação concluída. WhatsApp autorizado: +55 32 99967-3451. n8n continua pendente.

## Credenciais
As duas credenciais necessárias foram autorizadas expressamente para a produção do projeto Netlify GeekSwim:
- DATABASE_URL, que inclui a senha do banco.
- SUPABASE_SERVICE_ROLE_KEY, usada apenas pelo servidor para imagens.
Uso restrito a produção, com Builds/Functions/Runtime. Sem valores em Deploy Previews, branches, agentes ou desenvolvimento local. Não ampliar esse acesso em mudanças futuras sem autorização.

A credencial administrativa online é diferente da senha inicial local, que estava reutilizada em testes. A nova credencial foi gerada aleatoriamente e está apenas em .store/admin-access-cloud.txt. Nunca commitar este arquivo nem publicar seus valores.

Os arquivos .env.cloud.local, .store, output e produtos estão fora do Git. As credenciais não são incluídas em NEXT_PUBLIC_ nem em next.config.env.

## Validação
- Oito suítes completas passaram após adaptação (log privado .store/infra-tests-final.log).
- Lint e TypeScript passaram.
- Prévia Supabase: 22 páginas, 27 imagens, login administrativo e edição transacional sem mudança de conteúdo passaram.
- Copia privada de recuperação pré-migração: .store/cloud-migration/; contagens e hashes nos manifestos.
- Publicação externa conferida: 22 páginas, 27 imagens, cabeçalhos, seis preços aprovados, login administrativo com cookie Secure/HttpOnly, 13 rascunhos privados e pagamentos desativados. HTML inicial sem os valores secretos verificados. Captura: output/infraestrutura/loja-online.jpg.

## Limites
Os planos gratuitos têm limites de uso e não equivalem a operação ilimitada. Não há contratação paga nem cartão cadastrado por esta automação. O dossiê antigo da Área de Trabalho não se atualiza automaticamente.

