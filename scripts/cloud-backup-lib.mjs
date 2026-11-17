import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, relative, isAbsolute, join } from "node:path";

export const sha256 = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
export function inside(folder, name) {
  if (
    typeof name !== "string" ||
    name.includes("\\") ||
    name.split("/").some((part) => !part || part === "." || part === "..")
  )
    throw Error("Caminho inválido no backup.");
  const path = resolve(folder, name),
    child = relative(folder, path);
  if (!child || child.startsWith("..") || isAbsolute(child))
    throw Error("Caminho inválido no backup.");
  return path;
}
export function postgresEnvironment(connection, folder) {
  const url = new URL(connection);
  if (!["postgres:", "postgresql:"].includes(url.protocol))
    throw Error("Conexão PostgreSQL inválida.");
  const env = {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    PGSSLMODE: "verify-full",
  };
  if (process.env.SUPABASE_DB_CA_BASE64) {
    const path = join(folder, "database-ca.crt");
    writeFileSync(
      path,
      Buffer.from(process.env.SUPABASE_DB_CA_BASE64, "base64"),
      { mode: 0o600 },
    );
    env.PGSSLROOTCERT = path;
  }
  return env;
}
export async function pgTool(command, args, env) {
  const executable = env.GEEK_SWIM_PG_BIN
    ? join(
        resolve(env.GEEK_SWIM_PG_BIN),
        command + (process.platform === "win32" ? ".exe" : ""),
      )
    : command;
  await new Promise((done, fail) => {
    const child = spawn(executable, args, {
      env,
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"],
    });
    const timer = setTimeout(() => {
      child.kill();
      fail(Error(command + " excedeu o tempo limite."));
    }, 300000);
    // Do not echo tool diagnostics: connection strings can contain credentials.
    child.stderr.resume();
    child.once("error", () => {
      clearTimeout(timer);
      fail(
        Error(
          command +
            " indisponível. Instale os utilitários PostgreSQL compatíveis.",
        ),
      );
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) done();
      else
        fail(Error(command + " falhou; confira versão, conexão e permissões."));
    });
  });
}
export function verifyCloudBackup(folder) {
  const manifest = JSON.parse(
    readFileSync(join(folder, "manifest.json"), "utf8"),
  );
  if (
    manifest.version !== 1 ||
    manifest.provider !== "supabase" ||
    !Array.isArray(manifest.files) ||
    !manifest.files.some((f) => f.name === "database.dump")
  )
    throw Error("Manifesto cloud inválido.");
  const seen = new Set();
  for (const file of manifest.files) {
    if (seen.has(file.name)) throw Error("Arquivo duplicado no manifesto.");
    seen.add(file.name);
    const bytes = readFileSync(inside(folder, file.name));
    if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256)
      throw Error("Integridade inválida: " + file.name);
  }
  if (
    !readFileSync(join(folder, "database.dump"))
      .subarray(0, 5)
      .equals(Buffer.from("PGDMP"))
  )
    throw Error("Dump PostgreSQL inválido.");
  return manifest;
}
