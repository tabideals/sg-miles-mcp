import { test } from "node:test";
import assert from "node:assert";
import { spawn } from "node:child_process";

function rpc(messages) {
  return new Promise((resolve, reject) => {
    const p = spawn("node", ["src/server.js"], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => { out += d; });
    p.on("error", reject);
    for (const m of messages) p.stdin.write(JSON.stringify(m) + "\n");
    const want = messages.filter((m) => m.id !== undefined).length;
    const iv = setInterval(() => {
      const lines = out.trim().split("\n").filter(Boolean);
      if (lines.length >= want) { clearInterval(iv); p.kill(); resolve(lines.map((l) => JSON.parse(l))); }
    }, 100);
    setTimeout(() => { clearInterval(iv); p.kill(); reject(new Error("timeout: " + out)); }, 15000);
  });
}
const init = [
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "t", version: "1" } } },
  { jsonrpc: "2.0", method: "notifications/initialized" },
];
test("initialize + tools/list exposes 4 tools", async () => {
  const r = await rpc([...init, { jsonrpc: "2.0", id: 2, method: "tools/list" }]);
  const tools = r.find((x) => x.id === 2).result.tools.map((t) => t.name);
  assert.deepEqual(tools.sort(), ["card_changes", "cards", "mcc_lookup", "spontaneous_escapes"]);
});
test("mcc_lookup rejects path traversal slug", async () => {
  const r = await rpc([...init, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "mcc_lookup", arguments: { slug: "../changes" } } }]);
  const res = r.find((x) => x.id === 3);
  assert.ok(res.error || res.result?.isError, "traversal slug must error");
});
test("spontaneous_escapes rejects bad month", async () => {
  const r = await rpc([...init, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "spontaneous_escapes", arguments: { month: "2027-13-99" } } }]);
  const res = r.find((x) => x.id === 4);
  assert.ok(res.error || res.result?.isError);
});
