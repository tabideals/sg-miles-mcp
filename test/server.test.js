import { test } from "node:test";
import assert from "node:assert";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { buildUserAgent, sanitizeToken } from "../src/user-agent.js";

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
  assert.deepEqual(tools.sort(), ["get_spontaneous_escapes", "list_card_changes", "list_cards", "lookup_mcc"]);
});
test("lookup_mcc rejects path traversal slug", async () => {
  const r = await rpc([...init, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "lookup_mcc", arguments: { slug: "../changes" } } }]);
  const res = r.find((x) => x.id === 3);
  assert.ok(res.error || res.result?.isError, "traversal slug must error");
});
test("get_spontaneous_escapes rejects bad month", async () => {
  const r = await rpc([...init, { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_spontaneous_escapes", arguments: { month: "2027-13-99" } } }]);
  const res = r.find((x) => x.id === 4);
  assert.ok(res.error || res.result?.isError);
});

test("user-agent includes sanitized clientInfo from initialize", () => {
  assert.equal(
    buildUserAgent({ name: "claude-code", version: "2.1.0" }),
    "sg-miles-mcp/0.1.0 claude-code/2.1.0 (+https://tabideals.com)",
  );
});

test("user-agent falls back to package segment when clientInfo absent", () => {
  for (const absent of [undefined, null, {}, { name: "" }, { name: "///" }, { name: 42 }]) {
    assert.equal(buildUserAgent(absent), "sg-miles-mcp/0.1.0 (+https://tabideals.com)");
  }
});

test("user-agent strips header-unsafe characters from clientInfo", () => {
  const ua = buildUserAgent({ name: "evil client\r\nX-Injected: 1", version: "1.0 (beta)/x" });
  assert.equal(ua, "sg-miles-mcp/0.1.0 evilclientX-Injected1/1.0betax (+https://tabideals.com)");
  assert.ok(!/[\r\n ]/.test(ua.split(" (+")[0].split(" ").slice(1).join("")));
});

test("user-agent truncates long client name and version", () => {
  const ua = buildUserAgent({ name: "a".repeat(200), version: "9".repeat(200) });
  assert.equal(ua, `sg-miles-mcp/0.1.0 ${"a".repeat(64)}/${"9".repeat(32)} (+https://tabideals.com)`);
  assert.equal(sanitizeToken("ok_name-1.2", 64), "ok_name-1.2");
});

test("user-agent omits slash when client version missing", () => {
  assert.equal(buildUserAgent({ name: "some-client" }), "sg-miles-mcp/0.1.0 some-client (+https://tabideals.com)");
});

test("server sends no X- headers and reads clientInfo from handshake", () => {
  const src = readFileSync(new URL("../src/server.js", import.meta.url), "utf8");
  assert.ok(!/["']x-/i.test(src), "no X- headers");
  assert.ok(src.includes("getClientVersion()"), "clientInfo from initialize handshake");
});
