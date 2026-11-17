import "server-only";
import {randomUUID} from "node:crypto";
import {accountDatabase} from "./accounts";

// Short, durable claims. Network calls happen after the claim commits.
export async function jobsDatabase(){
  const db=await accountDatabase();
  await db.exec("CREATE TABLE IF NOT EXISTS operational_jobs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,expires_at BIGINT NOT NULL)");
  return db;
}
export async function claimJob(id:string,ttlMs=60000){
  const db=await jobsDatabase(),owner=randomUUID(),now=Date.now();
  const row=await db.prepare("INSERT INTO operational_jobs(id,owner,expires_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at WHERE operational_jobs.expires_at<=? RETURNING owner").get(id,owner,now+ttlMs,now);
  return row?.owner===owner?owner:null;
}
export async function releaseJob(id:string,owner:string){
  await (await jobsDatabase()).prepare("DELETE FROM operational_jobs WHERE id=? AND owner=?").run(id,owner);
}
