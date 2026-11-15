# Segurança — revisão de 14/11/2026

Esta entrega reforça a aplicação; não é garantia de invulnerabilidade, certificação ou pentest independente. O pedido de manter a senha administrativa `[CREDENCIAL PRIVADA — CONSULTE O ARQUIVO LOCAL]` foi confirmado pelo proprietário. Essa senha continua sendo uma vulnerabilidade importante e deve ser substituída antes de exposição pública.

## Alterações implementadas

- Cabeçalhos globais: CSP, bloqueio de enquadramento, prevenção de MIME sniffing, política de referência, restrição de permissões do navegador e recursos com mesma origem. Removida identificação X-Powered-By. Área administrativa com noindex/nofollow/noarchive.
- HSTS quando o build usa `GEEK_SWIM_SITE_ORIGIN` HTTPS. Não foi ativado no endereço local HTTP. Cookies HttpOnly/SameSite existentes preservados; Secure em HTTPS ou com `GEEK_SWIM_SECURE_COOKIE=true`.
- Leitura limitada por bytes em cadastro, login, perfil, acervo, reserva, assistente, administração, upload e callback OAuth POST. Limites aplicados mesmo sem Content-Length; prazo de leitura de 15 segundos; JSON exige Content-Type adequado e objeto válido.
- Upload autenticado limitado a 6 MB de requisição e 5 MB de arquivo, com limite de frequência. Validação real e reprocessamento JPEG/PNG/WebP continuam ativos. SVG e arquivos falsos são recusados. Fotos recebem nomes aleatórios; arquivos internos não são servidos pela aplicação.
- Limitação adicional de login por cliente de rede, sem confiar em X-Forwarded-For por padrão. Cabeçalhos forjados não alteram o bucket de tentativas. Limites de reservas por conta, limpeza dos registros expirados e limite de upload por administrador.
- Proteção de origem revisada; quando não há domínio configurado, localhost e 127.0.0.1 na mesma porta são aceitos no ambiente local. Domínio de produção configurado continua com origem exata. Não foi liberado CORS genérico.
- Reserva valida tipos e quantidade, preserva os identificadores UUID dos produtos criados pelo administrador, calcula preço no servidor e soma linhas do mesmo produto antes de conferir estoque. Não confia em nomes/preços enviados pelo navegador.
- SQL parametrizado, autorização de cada API, isolamento entre clientes e administradores, scrypt e tokens opacos existentes foram revisados e mantidos. Não foram identificados usos de eval ou HTML arbitrário nos componentes próprios na busca realizada.
- Override minimatch 11.0.8 corrigiu os alertas moderados das ferramentas de desenvolvimento. `npm audit --omit=dev` retornou zero vulnerabilidades conhecidas. Auditoria completa: três alertas baixos na cadeia shadcn → deepmerge; o registro consultado ainda oferecia deepmerge 4.3.1, afetado pelo alerta. Não foi aplicado downgrade incompatível do shadcn nem `audit fix --force`.

## Limites da CSP

A aplicação usa cache de componentes, páginas estáticas e scripts de hidratação do Next.js. A política mantém `unsafe-inline` para scripts/estilos necessários nessa arquitetura. Ela restringe fontes externas, objetos, formulários e enquadramento, mas não equivale a uma CSP estrita contra toda injeção inline. `unsafe-eval` é permitido somente em desenvolvimento, não no build de produção. Migrar para nonce por resposta exige rever renderização dinâmica/cache; não foi feito silenciosamente nesta entrega.

## Validação realizada

Build de produção `.next/security`, ESLint e TypeScript. Testes locais de administração, contas, OAuth, tokens OIDC, assistente e reservas. Foram adicionadas regressões para arquivos privados retornando 404, cabeçalhos, ausência de X-Powered-By, JSON nulo, mídia incorreta, corpo grande sem Content-Length, identificador UUID, estoque somado e tentativas com IP forjado.

Os testes usam dados temporários, sem ataques a serviços de terceiros. OAuth foi testado localmente com tokens de teste, não com contas reais Google/Apple. Nenhum teste volumétrico de DDoS foi executado.

## Configuração necessária na hospedagem

1. Usar HTTPS, `GEEK_SWIM_SITE_ORIGIN=https://SEU_DOMINIO`, cookies seguros e rebuild após definir o domínio para incluir HSTS. `AUTH_BASE_URL` deve usar o mesmo domínio para OAuth.
2. Manter `.store`, arquivos de ambiente, backups e código de servidor fora da pasta pública. Hospedar com usuário sem privilégio administrativo e armazenamento persistente restrito. Criptografia de disco, permissões e backup dependem do provedor/Windows; não foram configurados nesta revisão.
3. Só usar `GEEK_SWIM_TRUST_PROXY=true` se o proxy substitui o cabeçalho de IP e o servidor não aceita conexões externas diretas. Sem isso, os limites de rede compartilham um bucket conservador. Para várias instâncias, adicionar limites distribuídos no proxy/WAF.
4. Configurar firewall, limites de conexão/corpo/tempo no proxy, WAF/CDN com proteção DDoS, monitoramento e alertas. Esses serviços externos não estão conectados nem ativados por esta entrega.
5. Fazer backup consistente dos bancos SQLite e fotos, testar restauração e atualizar dependências regularmente. Rever os três alertas baixos restantes e proteger o ambiente de desenvolvimento/MCP.
6. Trocar a senha fraca e considerar MFA antes do lançamento. MFA e recuperação administrativa por e-mail não foram implementados.

Google/Apple, envio de e-mail, pagamento e integração externa com IA exigem suas credenciais e configuração próprias. A loja mantém suas alternativas locais existentes; esta revisão não inventa chaves nem ativa integrações sem configuração.

## Referências

- [OWASP: HTTP Security Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)
- [OWASP: Denial of Service](https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html)
- [Advisory deepmerge](https://github.com/advisories/GHSA-gcqx-w48m-w2h4)
- Guias locais da versão instalada do Next.js: headers, CSP e Proxy em `node_modules/next/dist/docs/`.
