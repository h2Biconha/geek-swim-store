import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

// Exercise the configured Windows command over MCP stdio, without changing files.
const child = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", "npx.cmd --yes shadcn@4.23.0 mcp --cwd ."], {
  cwd: process.cwd(), windowsHide: true, stdio: ["pipe", "pipe", "pipe"],
});
let sequence = 0, buffer = "", stderr = "";
const pending = new Map();
child.stderr.on("data", chunk => { stderr += chunk; });
child.stdout.on("data", chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
    try {
      const message = JSON.parse(line);
      const request = pending.get(message.id);
      if (request) {
        clearTimeout(request.timer); pending.delete(message.id);
        if (message.error) request.reject(new Error(JSON.stringify(message.error)));
        else request.resolve(message.result);
      }
    } catch { /* Ignore CLI status output; protocol messages must be JSON. */ }
  }
});
child.on("error", error => { for (const request of pending.values()) request.reject(error); });
child.on("exit", code => { for (const request of pending.values()) request.reject(new Error(`MCP exited (${code}): ${stderr}`)); });
function send(message) { child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n"); }
function request(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`MCP timeout: ${method}; ${stderr}`)); }, 60000);
    pending.set(id, { resolve, reject, timer }); send({ id, method, params });
  });
}
try {
  const initialization = await request("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "geek-swim-verification", version: "1.0.0" } });
  assert.ok(initialization.serverInfo);
  send({ method: "notifications/initialized" });
  const { tools } = await request("tools/list");
  assert.ok(tools.length > 0);
  console.log("MCP handshake:", initialization.serverInfo);
  console.log("Tools:", tools.map(tool => tool.name).join(", "));
  const results = { initialization, tools: tools.map(({ name, inputSchema }) => ({ name, inputSchema })) };
  for (const [name, args] of [
    ["get_project_registries", {}],
    ["search_items_in_registries", { registries: ["@react-bits"], query: "FadeContent", limit: 4 }],
    ["view_items_in_registries", { items: ["@react-bits/SpotlightCard-TS-CSS"] }],
    ["get_add_command_for_items", { items: ["@react-bits/FadeContent-TS-CSS"] }],
  ]) {
    const tool = tools.find(tool => tool.name === name || tool.name.endsWith(`_${name}`));
    assert.ok(tool, `Missing tool: ${name}`);
    const result = await request("tools/call", { name: tool.name, arguments: args });
    assert.ok(!result.isError, JSON.stringify(result));
    const output = JSON.stringify(result);
    if (name === "get_project_registries") assert.match(output, /@react-bits/);
    if (name === "search_items_in_registries") assert.match(output, /FadeContent-TS-CSS/);
    if (name === "view_items_in_registries") assert.match(output, /SpotlightCard/);
    if (name === "get_add_command_for_items") assert.match(output, /shadcn/);
    results[name] = result;
    console.log("PASS:", name, output.slice(0, 200));
  }
  mkdirSync(".react-bits-backup", { recursive: true });
  writeFileSync(".react-bits-backup/mcp-verification.json", JSON.stringify(results, null, 2));
} finally {
  for (const request of pending.values()) clearTimeout(request.timer);
  child.stdin.end(); child.kill();
}
