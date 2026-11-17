import "server-only";
import { AccountError } from "./errors";
import { isIP } from "node:net";

// Trust forwarded addresses only behind a proxy that replaces client headers.
export function clientKey(request: Request): string {
  // Netlify sets and sanitizes this header. Never trust it outside that runtime.
  const address = process.env.NETLIFY === "true"
    ? request.headers.get("x-nf-client-connection-ip")?.trim()
    : process.env.GEEK_SWIM_TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      : undefined;
  return address && isIP(address) ? address : "shared";
}

export async function readBody(request: Request, limit: number): Promise<Buffer> {
  if (Number(request.headers.get("content-length") || 0) > limit) throw new AccountError("Solicitação muito grande.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new AccountError("Dados inválidos.");
  const chunks: Uint8Array[] = []; let size = 0, expired = false;
  const deadline = setTimeout(() => { expired = true; void reader.cancel().catch(() => {}); }, 15000);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (expired) throw new AccountError("Tempo de envio excedido.",408);
      if (done) break;
      size += value.byteLength;
      if (size > limit) { void reader.cancel().catch(() => {}); throw new AccountError("Solicitação muito grande.", 413); }
      chunks.push(value);
    }
  } finally { clearTimeout(deadline); reader.releaseLock(); }
  return Buffer.concat(chunks);
}

export async function readJson(request: Request, limit = 32768): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new AccountError("Use JSON nesta solicitação.", 415);
  const body: unknown = JSON.parse((await readBody(request, limit)).toString("utf8"));
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new AccountError("Dados inválidos.");
  return body as Record<string, unknown>;
}
