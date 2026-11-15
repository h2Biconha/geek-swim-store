import { createRemoteJWKSet,jwtVerify,type JWTVerifyGetKey } from "jose";
export type SocialProvider="google"|"apple";
export type VerifiedIdentity={provider:SocialProvider;subject:string;email?:string;name:string};
const keys={google:createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs")),apple:createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"))};

/** The optional key is for isolated cryptographic tests, never supplied by a request. */
export async function verifyIdentity(provider:SocialProvider,token:string,clientId:string,nonce:string,key:JWTVerifyGetKey|CryptoKey=keys[provider]):Promise<VerifiedIdentity>{
  const {payload}=await jwtVerify(token,key as JWTVerifyGetKey,{algorithms:["RS256"],issuer:provider==="google"?["https://accounts.google.com","accounts.google.com"]:"https://appleid.apple.com",audience:clientId,requiredClaims:["iss","aud","sub","iat","exp","nonce"],maxTokenAge:"10m",clockTolerance:5});
  if(payload.nonce!==nonce||typeof payload.sub!=="string"||!payload.sub||payload.sub.length>255)throw new Error("Invalid identity binding");
  if((payload.azp!==undefined&&payload.azp!==clientId)||(Array.isArray(payload.aud)&&payload.aud.length>1&&payload.azp!==clientId))throw new Error("Invalid authorized party");
  const verified=payload.email_verified===true||payload.email_verified==="true";
  const email=verified&&typeof payload.email==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)&&payload.email.length<=150?payload.email.toLowerCase():undefined;
  return {provider,subject:payload.sub,email,name:typeof payload.name==="string"?payload.name.slice(0,100):""};
}
