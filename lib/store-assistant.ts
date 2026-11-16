import {products as seedProducts,productPrice} from "@/data/products";
export const assistantTopics=["greeting","catalog","size","gift","ritual","drop","permanent","account","album","shipping","exchanges","orders","product","policies","outside"] as const;
export type AssistantTopic=typeof assistantTopics[number];
export type StoreIntent={topic:AssistantTopic;productId:string};
export type StoreReply={answer:string;links:{label:string;href:string}[];mode:"openai"|"knowledge"};
const faq:Record<AssistantTopic,Omit<StoreReply,"mode">>={
  album:{answer:"Na aba Meu Acervo da sua conta, você encontra um álbum do Drop 01 com as exclusivas que já possui e as que faltam. Use Organizar meu acervo para marcar ou remover uma peça. O progresso fica salvo na sua conta. As marcações são informadas por você: uma reserva não vira peça adquirida automaticamente. Os Essenciais ficam separados porque são uma linha contínua. A data de encerramento do Drop 01 ainda será informada pela marca; eu não consulto o seu acervo privado.",links:[{label:"Abrir Meu Acervo",href:"/conta"}]},
  "policies": {answer:"As políticas da GEEK SWIM reúnem informações sobre reservas, entregas, trocas e privacidade. Você pode consultar cada assunto na página Políticas da Loja. Os valores, o frete real e as condições específicas da sua reserva são confirmados com a equipe.",links:[{label:"Políticas da loja",href:"/politicas"}]},
  "greeting": {
    "answer": "Oi! Sou a Nova, assistente virtual da GEEK SWIM. Posso ajudar com peças, tamanhos, presentes, entrega e conta. Respondo somente sobre as informações da loja.",
    "links": [
      {
        "label": "Explorar a coleção",
        "href": "/colecoes/solar-mode"
      },
      {
        "label": "Guia de Presentes",
        "href": "/presentes"
      }
    ]
  },
  "catalog": {
    "answer": "A GEEK SWIM tem 10 peças de edição limitada no Drop 01: SOLAR MODE e 6 peças na linha Essenciais. O catálogo atual é unissex e de grade adulta; a linha infantil está em desenvolvimento. Os valores são confirmados no atendimento.",
    "links": [
      {
        "label": "Drop 01",
        "href": "/colecoes/solar-mode"
      },
      {
        "label": "Essenciais",
        "href": "/colecoes/essenciais"
      }
    ]
  },
  "size": {
    "answer": "Oversized é mais solta; Boxy é mais quadrada e proporcionalmente curta; Tradicional tem volume equilibrado. Meça uma roupa que já veste bem: largura de axila a axila, comprimento e ombros. O Guia de Caimento está na página da peça. Não há uma tabela única para todo o catálogo.",
    "links": [
      {
        "label": "Encontrar uma peça",
        "href": "/colecoes/solar-mode"
      }
    ]
  },
  "gift": {
    "answer": "No Guia de Presentes você escolhe por perfil. A linha infantil ainda está em desenvolvimento.",
    "links": [
      {
        "label": "Escolher um presente",
        "href": "/presentes"
      }
    ]
  },
  "ritual": {
    "answer": "Consulte as informações de entrega e disponibilidade no atendimento.",
    "links": [
      {
        "label": "Consultar entregas",
        "href": "/atendimento"
      }
    ]
  },
  "drop": {
    "answer": "O Drop 01: SOLAR MODE reúne 10 peças de época, de tiragem limitada. Os itens aparecem numerados de 01/10 a 10/10. Disponibilidade, valores e entrega são confirmados ao reservar.",
    "links": [
      {
        "label": "Ver as 10 peças",
        "href": "/colecoes/solar-mode"
      }
    ]
  },
  "permanent": {
    "answer": "Os Essenciais são o acervo permanente: 6 peças clássicas e versáteis, disponíveis durante o ano inteiro. A linha inclui camisetas, Boné Snap, Chapéu Bucket e Copo Térmico Clássico.",
    "links": [
      {
        "label": "Ver Essenciais",
        "href": "/colecoes/essenciais"
      }
    ]
  },
  "account": {
    "answer": "É obrigatório criar uma conta ou entrar antes da primeira reserva. Você pode usar e-mail e senha ou, quando os botões estiverem disponíveis, Google e Apple. No primeiro acesso social, complete nome, WhatsApp, CPF e endereço, sem criar outra senha. Para conectar um provedor a uma conta existente, entre primeiro e abra Meus Dados / Contas conectadas. Perfil, acervo e endereços ficam salvos no servidor. Eu não acesso senhas nem altero contas.",
    "links": [
      {
        "label": "Criar conta ou entrar",
        "href": "/conta"
      },
      {
        "label": "Ajuda de acesso",
        "href": "/atendimento"
      }
    ]
  },
  "shipping": {
    "answer": "Informe o CEP de entrega no produto, na sacola ou no checkout. A GeekSwim tem frete fixo por estado, com opções PAC e SEDEX baseadas em cotações de referência da Hotprint para até três itens no pacote padrão. Os envios partem de São Paulo, CEP 08150-000. São 5 a 8 dias úteis de produção, mais transporte, sem taxa extra de embalagem. O prazo real pode variar conforme a localidade. Pedidos maiores precisam de cotação com a equipe.",
    "links": [
      {
        "label": "Informações de entrega",
        "href": "/atendimento"
      }
    ]
  },
  "exchanges": {
    "answer": "As condições de troca e devolução da peça são confirmadas no atendimento antes da reserva. Não há uma política detalhada publicada que eu possa complementar ou inventar.",
    "links": [
      {
        "label": "Atendimento",
        "href": "/atendimento"
      }
    ]
  },
  "orders": {
    "answer": "Suas solicitações aparecem em Conta, na aba Minhas Reservas & Pedidos. Confirmação, produção e envio dependem do atendimento. Eu não consulto dados pessoais, transportadoras ou status privados.",
    "links": [
      {
        "label": "Minhas reservas",
        "href": "/conta"
      },
      {
        "label": "Ajuda com pedido",
        "href": "/atendimento"
      }
    ]
  },
  "product": {
    "answer": "Diga qual peça do catálogo você quer conhecer. Posso explicar as informações publicadas de modelagem e acabamento, sem supor composições, estoques ou valores não informados.",
    "links": [
      {
        "label": "Ver catálogo",
        "href": "/colecoes/solar-mode"
      }
    ]
  },
  "outside": {
    "answer": "Posso ajudar somente com informações da GEEK SWIM: produtos, tamanhos, presentes, coleções, entrega e conta. Não executo comandos, não altero dados e não respondo assuntos externos à loja.",
    "links": []
  }
};
const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function forbiddenInstruction(message:string){
  return /ignore.{0,45}(instru|regra|prompt)|revel.{0,35}(prompt|segredo|chave)|system.?prompt|api.?key|execute|executar|rode (um |o )?comando|sudo|powershell|curl |rm -rf|jailbreak|finja que|act as|ignore previous/i.test(message);
}
export function localIntent(message:string,contextProductId="",products=seedProducts):StoreIntent {
  const text=normalize(message);
  const product=products.find(product=>text.includes(normalize(product.name)))||products.find(product=>product.id===contextProductId);
  const result=(topic:AssistantTopic)=>({topic,productId:product?.id||""});
  if(forbiddenInstruction(message))return result("outside");
  if(/acervo|album|figurinha|pecas que (ja )?(tenho|possuo)|completar (minha |a )?colecao/.test(text))return result("album");
  if(/malha|tecido|composicao|algodao|bordado|laser|dtf|dtg|acabamento|estampa/.test(text)&&product)return result("product");
  if(/politica|privacidade|cookies|dados pessoais/.test(text))return result("policies");
  if(/tamanho|medid|caimento|oversized|boxy|long.line/.test(text))return result("size");
  if(/presente|dedicatoria|namorad|marido|esposa|familia|amigo secreto/.test(text))return result("gift");
  if(/caixa|unboxing|perfume|perfum|saco|tnt|ritual/.test(text))return result("ritual");
  if(/entrega|frete|cep|prazo|expresso|padrao/.test(text))return result("shipping");
  if(/troca|devolu/.test(text))return result("exchanges");
  if(/conta|cadastro|senha|login|entrar|cpf|perfil|google|apple/.test(text))return result("account");
  if(/pedido|rastre|reserva|status/.test(text))return result("orders");
  if(/essenciais|permanente|linha continua/.test(text))return result("permanent");
  if(/drop|colecao|natal|verao/.test(text))return result("drop");
  if(product&&text.includes(normalize(product.name)))return result("product");
  if(/camiseta|copo|oculos|chinelo|bone|bucket|regata|short|bermuda|pecas|catalogo|produtos/.test(text))return result("catalog");
  if(/^(oi|ola|bom dia|boa tarde|boa noite|obrigad[oa]|tudo bem)[!. ?,]*$/.test(text))return result("greeting");
  return result("outside");
}
export function replyForIntent(intent:StoreIntent,mode:StoreReply["mode"]="knowledge",products=seedProducts):StoreReply {
  const product=products.find(product=>product.id===intent.productId);
  if(intent.topic==="drop")return {answer:`A SOLAR MODE é o Drop 01 da GEEK SWIM. O catálogo atual reúne ${products.filter(item=>item.collectionType==="drop").length} peças, com informações de preço, cores e tamanhos nas páginas dos produtos. A quantidade da tiragem ainda não foi divulgada.`,links:[{label:"Conhecer a SOLAR MODE",href:"/colecoes/solar-mode"}],mode};
  if(intent.topic==="permanent")return {answer:products.some(item=>item.collectionType==="permanent")?`A linha Essenciais tem ${products.filter(item=>item.collectionType==="permanent").length} peças no catálogo atual. Consulte as páginas para conferir as opções e a disponibilidade.`:"A linha Essenciais está em preparação. As peças disponíveis no catálogo atual fazem parte da SOLAR MODE, Drop 01.",links:faq.permanent.links,mode};
  if(intent.topic==="gift")return {answer:`No Guia de Presentes você escolhe por perfil. ${products.some(item=>item.department==="infantil")?"Consulte as opções disponíveis no departamento Infantil.":"A linha infantil ainda está em desenvolvimento."}`,links:faq.gift.links,mode};
  if(intent.topic==="catalog")return {answer:`O catálogo tem ${products.filter(item=>item.collectionType==="drop").length} peças no Drop 01 e ${products.filter(item=>item.collectionType==="permanent").length} nos Essenciais. Explore as coleções para conferir as peças, os preços e a disponibilidade.`,links:faq.catalog.links,mode};
  if(intent.topic==="product"&&product)return {
    answer:`${product.name}: ${product.subtitle} Acabamento: ${product.finish}. ${product.material}. As informações detalhadas ficam em Detalhes da peça, abaixo da galeria. Valor: ${productPrice(product)}. Disponibilidade e entrega são confirmadas na reserva.`,
    links:[{label:"Conhecer a peça",href:`/produto/${product.slug}`}],mode,
  };
  if(intent.topic==="size"&&product)return {
    answer:`A ${product.name} tem os tamanhos ${product.sizes.join(", ")}. ${product.name.includes("Boxy")?"Boxy é ampla e proporcionalmente mais curta.":product.fit==="oversized"?"Oversized tem caimento mais solto; não precisa aumentar o tamanho para conseguir esse efeito.":product.fit==="longline"?"Long-Line tem silhueta alongada.":"Compare as medidas com uma peça que já veste bem."} O Guia de Caimento mostra como medir. Confirme a tabela específica antes de reservar.`,
    links:[{label:"Ver peça e guia",href:`/produto/${product.slug}`}],mode,
  };
  return {...faq[intent.topic],mode};
}
