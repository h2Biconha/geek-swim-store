import "server-only";
import { createHash,randomBytes,randomUUID,timingSafeEqual } from "node:crypto";
import { accountDatabase,AccountError,validateProfile } from "./accounts";
import type { CustomerProfile } from "@/context/AuthContext";
import type { SocialProvider,VerifiedIdentity } from "@/lib/oidc";

export type OAuthTransaction={provider:SocialProvider;nonce:string;verifier:string;redirectUri:string;resume:boolean;customerId:string|null;sessionHash:string|null};
export type PendingIdentity=VerifiedIdentity&{email:string;resume:boolean};
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
async function db(){const database=(await accountDatabase());(await database.exec(`CREATE TABLE IF NOT EXISTS oauth_transactions(state_hash TEXT PRIMARY KEY,browser_hash TEXT NOT NULL,payload TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS oauth_pending(token_hash TEXT PRIMARY KEY,payload TEXT NOT NULL,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS oauth_identities(provider TEXT NOT NULL,subject TEXT NOT NULL,customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,PRIMARY KEY(provider,subject),UNIQUE(customer_id,provider));`));return database;}
export async function createOAuthTransaction(value:OAuthTransaction){const database=(await db());const now=Date.now();(await database.prepare("DELETE FROM oauth_transactions WHERE expires_at<?").run(now));(await database.prepare("DELETE FROM oauth_pending WHERE expires_at<?").run(now));const state=randomBytes(32).toString("base64url"),browser=randomBytes(32).toString("base64url");(await database.prepare("INSERT INTO oauth_transactions VALUES(?,?,?,?)").run(hash(state),hash(browser),JSON.stringify(value),now+600000));return {state,browser};}
export async function consumeOAuthTransaction(provider:SocialProvider,state:string,browser:string|undefined){
  if(!browser||state.length>100||browser.length>100)throw new AccountError("Sessão de acesso expirada.");
  const database=(await db());const row=(await database.prepare("SELECT * FROM oauth_transactions WHERE state_hash=? AND expires_at>?").get(hash(state),Date.now()));
  if(!row||!timingSafeEqual(Buffer.from(String(row.browser_hash),"hex"),Buffer.from(hash(browser),"hex")))throw new AccountError("Sessão de acesso expirada.");
  const value=JSON.parse(String(row.payload)) as OAuthTransaction;if(value.provider!==provider)throw new AccountError("Provedor inválido.");(await database.prepare("DELETE FROM oauth_transactions WHERE state_hash=?").run(hash(state)));return value;
}
export async function identityCustomer(identity:VerifiedIdentity):Promise<CustomerProfile|null> {const row=(await (await db()).prepare("SELECT c.profile FROM oauth_identities i JOIN customers c ON c.id=i.customer_id WHERE i.provider=? AND i.subject=?").get(identity.provider,identity.subject));return row?JSON.parse(String(row.profile)) as CustomerProfile:null;}
export async function linkIdentity(customerId:string,identity:VerifiedIdentity){try{const existing=(await identityCustomer(identity));if(existing&&existing.id===customerId)return;(await (await db()).prepare("INSERT INTO oauth_identities VALUES(?,?,?)").run(identity.provider,identity.subject,customerId));}catch(error){if(error instanceof Error&&error.message.includes("UNIQUE"))throw new AccountError("Esta identidade já está conectada a uma conta.",409);throw error;}}
export async function connectedProviders(customerId:string){return (await (await db()).prepare("SELECT provider FROM oauth_identities WHERE customer_id=?").all(customerId)).map(row=>String(row.provider));}
export async function activeLinkSession(customerId:string,sessionHash:string|null){return !!sessionHash&&!!(await (await db()).prepare("SELECT token_hash FROM sessions WHERE customer_id=? AND token_hash=? AND expires_at>?").get(customerId,sessionHash,Date.now()));}
export async function createPendingIdentity(identity:VerifiedIdentity,resume:boolean){if(!identity.email)throw new AccountError("O provedor não confirmou um e-mail válido.");if((await (await db()).prepare("SELECT id FROM customers WHERE email=?").get(identity.email)))throw new AccountError("Entre na conta existente antes de conectar o provedor.",409);const token=randomBytes(32).toString("hex");(await (await db()).prepare("INSERT INTO oauth_pending VALUES(?,?,?)").run(hash(token),JSON.stringify({...identity,resume}),Date.now()+900000));return token;}
export async function pendingIdentity(token:string|undefined):Promise<PendingIdentity|null> {if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const row=(await (await db()).prepare("SELECT payload FROM oauth_pending WHERE token_hash=? AND expires_at>?").get(hash(token),Date.now()));return row?JSON.parse(String(row.payload)) as PendingIdentity:null;}
export async function discardPendingIdentity(token:string|undefined){if(token)(await (await db()).prepare("DELETE FROM oauth_pending WHERE token_hash=?").run(hash(token)));}
export async function completeSocialAccount(token:string|undefined,input:unknown):Promise<CustomerProfile> {
  const pending=(await pendingIdentity(token));if(!pending)throw new AccountError("Seu acesso expirou. Continue com Google ou Apple novamente.",401);
  if(!input||typeof input!=="object")throw new AccountError("Complete seus dados.");
  const data=validateProfile({...input,email:pending.email});const id=randomUUID();const profile={...data,id};const database=(await db());(await database.exec("BEGIN IMMEDIATE"));
  try{(await database.prepare("INSERT INTO customers VALUES(?,?,?,?,?,?)").run(id,data.email,data.cpf.replace(/\D/g,""),"!social-only",JSON.stringify(profile),Date.now()));(await database.prepare("INSERT INTO oauth_identities VALUES(?,?,?)").run(pending.provider,pending.subject,id));(await discardPendingIdentity(token));(await database.exec("COMMIT"));return profile;}
  catch(error){(await database.exec("ROLLBACK"));if(error instanceof Error&&error.message.includes("UNIQUE"))throw new AccountError("Já existe um cadastro com estes dados. Entre na conta existente para conectar Google ou Apple.",409);throw error;}
}
