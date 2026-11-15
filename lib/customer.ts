export type Address = { cep:string; street:string; neighborhood:string; city:string; state:string; number:string; complement:string };
export const blankAddress:Address={cep:"",street:"",neighborhood:"",city:"",state:"",number:"",complement:""};
export function digits(value:string){return value.replace(/\D/g,"");}
export function maskCPF(value:string){return digits(value).slice(0,11).replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d)/,"$1.$2").replace(/(\d{3})(\d{1,2})$/,"$1-$2");}
export function maskCEP(value:string){return digits(value).slice(0,8).replace(/(\d{5})(\d)/,"$1-$2");}
export function validateCPF(value:string) {
  const cpf=digits(value);if(cpf.length!==11||/^(\d)\1{10}$/.test(cpf))return false;
  for(let position=9;position<11;position++){
    let sum=0;for(let i=0;i<position;i++)sum+=Number(cpf[i])*(position+1-i);
    const rest=sum%11;const check=rest<2?0:11-rest;if(Number(cpf[position])!==check)return false;
  }
  return true;
}
export async function lookupCEP(value:string,signal?:AbortSignal):Promise<Pick<Address,"cep"|"street"|"neighborhood"|"city"|"state">> {
  const cep=digits(value);if(cep.length!==8)throw new Error("Informe um CEP com 8 dígitos.");
  const response=await fetch(`https://viacep.com.br/ws/${cep}/json/`,{signal:signal||AbortSignal.timeout(10000)});
  if(!response.ok)throw new Error("Não foi possível consultar este CEP.");
  const result:unknown=await response.json();
  if(!result||typeof result!=="object"||!("localidade" in result)||!("uf" in result)||("erro" in result&&result.erro))throw new Error("CEP não encontrado. Confira os números.");
  const data=result as Record<string,string>;
  return {cep:maskCEP(cep),street:data.logradouro||"",neighborhood:data.bairro||"",city:data.localidade,state:data.uf};
}
