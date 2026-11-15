# Endereço gratuito e tela de indisponibilidade

Implementado em 14/11/2026.

A aplicação tem tela de erro com tentativa de recuperação (`app/error.tsx`) e tela independente do layout raiz (`app/global-error.tsx`). Nenhuma expõe mensagens de exceção, caminhos, credenciais ou stack traces. O componente mostra uma orientação específica se o navegador informar ausência de conexão. Não há recarregamento automático contínuo.

Prévia em `/indisponivel`. Versão autossuficiente em `/indisponivel.html`, com CSS embutido e sem scripts, fontes ou imagens externas. Para regenerar o arquivo após alterações visuais: `node scripts/generate-unavailable.mjs`.

## Quando o servidor não responde

Se o PC, a internet ou o processo servidor estiverem fora do ar, o próprio PC não consegue enviar nem essa página. O HTML está pronto para ser hospedado em outro servidor ou configurado no proxy/CDN como fallback. A configuração externa depende do serviço e do plano escolhido e não foi ativada nesta entrega. O proxy deve responder com status 503 e, quando apropriado, Retry-After; a prévia estática servida pela loja responde 200 e não é um detector de disponibilidade.

O navegador também não consegue mostrar automaticamente uma página nova do site em uma primeira visita sem conexão. Esta entrega não instala service worker nem faz cache de contas, painel, reservas ou dados privados.

## Endereço gratuito

O Cloudflare Quick Tunnel fornece um endereço temporário aleatório em `trycloudflare.com` sem conta nem domínio próprio. O endereço muda a cada novo túnel e não possui garantia de disponibilidade; o provedor o destina a testes e desenvolvimento. Não equivale a registrar grátis um domínio próprio nem a uma hospedagem permanente da loja.

Fonte: https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/

Não foi aberto túnel público ou porta do roteador nesta entrega. O painel continua com a senha fraca mantida por decisão do proprietário; proteger o painel antes de exposição externa. Para operar permanentemente em casa, preparar endereço estável, HTTPS, serviço de inicialização automática, backup e monitoramento. Um PC ligado ainda depende da energia, internet e processo funcionando.
