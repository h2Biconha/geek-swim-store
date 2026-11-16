import "server-only";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import QRCode from "qrcode";
import { staticPhonePix } from "@/lib/pix";
import { AccountError } from "./errors";

export async function getPixPayment(amountCents?:number,reference?:string) {
  if(["reservation","stripe"].includes(process.env.NEXT_PUBLIC_CHECKOUT_MODE||""))throw new AccountError("Pix manual indisponível neste checkout. Acompanhe seu pedido na conta.",503);
  let raw: unknown;
  try { raw = JSON.parse(await readFile(resolve(/* turbopackIgnore: true */ process.env.GEEK_SWIM_PIX_CONFIG_PATH || ".store/pix.json"),"utf8")); }
  catch { throw new AccountError("O Pix ainda não está disponível. Confirme o pagamento no atendimento.",503); }
  const config = raw as { key?: unknown; name?: unknown; city?: unknown; enabled?: unknown } | null;
  if (!config || config.enabled !== true || typeof config.key !== "string" || typeof config.name !== "string" || typeof config.city !== "string" || config.name.length > 100 || config.city.length > 100) throw new AccountError("Pix indisponível. Consulte o atendimento.",503);
  const payload = staticPhonePix(config.key,config.name,config.city,amountCents,reference);
  const qrCode = await QRCode.toDataURL(payload,{ errorCorrectionLevel:"M", margin:4, width:400, color:{dark:"#111111",light:"#ffffff"} });
  return { payload, qrCode, receiver:config.name, city:config.city, key:config.key };
}
