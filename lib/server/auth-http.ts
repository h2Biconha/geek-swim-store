import { unstable_rethrow } from "next/navigation";
import { NextRequest,NextResponse } from "next/server";
import { AccountError,sessionProfile } from "./accounts";
export const SESSION_COOKIE="geek_swim_session";
export function assertOrigin(request:NextRequest){
  const origin=request.headers.get("origin");
  const configured=process.env.GEEK_SWIM_SITE_ORIGIN;
  let valid=false;
  if(origin){try{
    const supplied=new URL(origin),target=new URL(configured||request.nextUrl.origin);
    valid=supplied.origin===origin&&supplied.origin===target.origin;
    // Local aliases may share a port; this exception never applies to public domains.
    if(!configured&&["localhost","127.0.0.1","[::1]"].includes(target.hostname)&&["localhost","127.0.0.1","[::1]"].includes(supplied.hostname))valid=supplied.protocol===target.protocol&&supplied.port===target.port;
  }catch{valid=false;}}
  if((origin&&!valid)||request.headers.get("sec-fetch-site")==="cross-site")throw new AccountError("Origem da solicitação não permitida.",403);
}
export async function requireCustomer(request:NextRequest){const profile=(await sessionProfile(request.cookies.get(SESSION_COOKIE)?.value));if(!profile)throw new AccountError("Crie sua conta ou entre para continuar a reserva.",401);return profile;}
export function sessionCookie(response:NextResponse,request:NextRequest,token:string,maxAge=30*86400){
  response.cookies.set(SESSION_COOKIE,token,{httpOnly:true,sameSite:"lax",secure:request.nextUrl.protocol==="https:"||process.env.GEEK_SWIM_SECURE_COOKIE==="true",path:"/",maxAge});
}
export function failure(error:unknown){
  unstable_rethrow(error);
  if(error instanceof AccountError)return NextResponse.json({error:error.message},{status:error.status,headers:{"Cache-Control":"no-store"}});
  if(error instanceof SyntaxError)return NextResponse.json({error:"Dados inválidos."},{status:400});
  console.error("Account operation failed:",error instanceof Error?error.name:"UnknownError");
  return NextResponse.json({error:"Não foi possível concluir agora. Tente novamente."},{status:500});
}
