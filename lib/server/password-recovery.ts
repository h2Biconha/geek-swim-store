import "server-only";
import {createHash,randomBytes,scrypt,createCipheriv,createDecipheriv} from "node:crypto";
import {promisify} from "node:util";
import {accountDatabase,rateLimit} from "./accounts";
import {AccountError} from "./errors";
import {stripeDatabase} from "./stripe-payments";

const derive=promisify(scrypt);
const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
export const recoveryMessage="Se houver uma conta com senha para este e-mail, enviaremos as instruções de recuperação.";
export function recoveryEnabled(){return Boolean(process.env.RESEND_API_KEY&&process.env.GEEK_SWIM_EMAIL_FROM&&process.env.GEEK_SWIM_OPERATIONS_TOKEN&&process.env.GEEK_SWIM_SITE_ORIGIN?.startsWith("https://"));}
export async function recoveryDatabase(){
  const db=await accountDatabase();
  await db.exec("CREATE TABLE IF NOT EXISTS password_resets(token_hash TEXT PRIMARY KEY,customer_id TEXT NOT NULL,password_hash TEXT NOT NULL,email TEXT NOT NULL,expires_at BIGINT NOT NULL)");
  return db;
}
export function sealRecovery(value:{email:string;token:string}){
  const iv=randomBytes(12),key=createHash("sha256").update(process.env.RESEND_API_KEY!).digest();
  const cipher=createCipheriv("aes-256-gcm",key,iv),bytes=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);
  return [iv,cipher.getAuthTag(),bytes].map(value=>value.toString("base64url")).join(".");
}
export function openRecovery(value:string):{email:string;token:string}{
  const [iv,tag,bytes]=value.split(".").map(value=>Buffer.from(value,"base64url"));
  const decipher=createDecipheriv("aes-256-gcm",createHash("sha256").update(process.env.RESEND_API_KEY!).digest(),iv);decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(bytes),decipher.final()]).toString("utf8"));
}
export async function requestPasswordRecovery(email:unknown,address:string){
  if(!recoveryEnabled())throw new AccountError("A recuperação por e-mail ainda não está disponível. Fale com o atendimento.",503);
  const normalized=typeof email==="string"?email.trim().toLowerCase():"";
  if(normalized.length>150||!/^\S+@\S+\.\S+$/.test(normalized))throw new AccountError("Confira seu e-mail.");
  await rateLimit("recovery:global",100,900000);
  if(address!=="shared")await rateLimit("recovery:address:"+address,10);
  await rateLimit("recovery:email:"+normalized,3);
  const db=await recoveryDatabase();await stripeDatabase();
  await db.prepare("DELETE FROM password_resets WHERE expires_at<?").run(Date.now());
  const row=await db.prepare("SELECT id,password_hash FROM customers WHERE email=?").get(normalized);
  if(!row||!String(row.password_hash).includes(":"))return;
  const token=randomBytes(32).toString("hex"),tokenHash=digest(token);
  await db.exec("BEGIN IMMEDIATE");
  try{
    await db.prepare("INSERT INTO password_resets VALUES(?,?,?,?,?)").run(tokenHash,String(row.id),String(row.password_hash),normalized,Date.now()+1800000);
    await db.prepare("INSERT INTO automation_outbox(id,event_type,payload,created_at,attempts) VALUES(?,?,?,?,0)").run("password-reset-"+tokenHash,"email.password_reset",JSON.stringify({sealed:sealRecovery({email:normalized,token})}),Date.now());
    await db.exec("COMMIT");
  }catch(error){await db.exec("ROLLBACK");throw error;}
}
export async function resetPassword(token:unknown,password:unknown){
  if(typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token))throw new AccountError("Link inválido ou expirado.",400);
  if(typeof password!=="string"||password.length<12||password.length>128)throw new AccountError("Use uma senha entre 12 e 128 caracteres.");
  const salt=randomBytes(16).toString("hex"),key=await derive(password,salt,64) as Buffer;
  const db=await recoveryDatabase();
  await db.exec("BEGIN IMMEDIATE");
  try{
    const row=await db.prepare("SELECT customer_id,password_hash,email FROM password_resets WHERE token_hash=? AND expires_at>?").get(digest(token),Date.now());
    if(!row)throw new AccountError("Link inválido ou expirado.");
    const changed=await db.prepare("UPDATE customers SET password_hash=? WHERE id=? AND password_hash=? AND email=?").run(salt+":"+key.toString("hex"),String(row.customer_id),String(row.password_hash),String(row.email));
    if(!changed.changes)throw new AccountError("Link inválido ou expirado.");
    await db.prepare("DELETE FROM sessions WHERE customer_id=?").run(String(row.customer_id));
    await db.prepare("DELETE FROM password_resets WHERE customer_id=?").run(String(row.customer_id));
    await db.exec("COMMIT");
  }catch(error){await db.exec("ROLLBACK");throw error;}
}
