#!/usr/bin/env node
// Zero-dependency MCP stdio server. Reads Tabi Deals public .json twins.
import readline from "node:readline";
const BASE = "https://tabideals.com";
const cache = new Map();
async function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 3600_000) return hit.data;
  const r = await fetch(BASE + path, { headers: { "user-agent": "sg-miles-mcp/0.1" } });
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  const data = await r.json();
  cache.set(path, { at: Date.now(), data });
  return data;
}
const tools = [
  { name: "mcc_lookup", description: "Look up a Singapore merchant's MCC by slug (e.g. grabfood, shopee). Returns Visa/Mastercard MCC by channel with confidence.", inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "card_changes", description: "Recent Singapore credit-card term changes (earn rate, welcome offer, fee, cap) from the Tabi ledger.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
  { name: "cards", description: "Singapore credit cards tracked by Tabi Deals with earn rates.", inputSchema: { type: "object", properties: {} } },
  { name: "spontaneous_escapes", description: "KrisFlyer Spontaneous Escapes routes for a month YYYY-MM.", inputSchema: { type: "object", properties: { month: { type: "string", pattern: "^\\d{4}-\\d{2}$" } }, required: ["month"] } },
];
async function call(name, args = {}) {
  if (name === "mcc_lookup") return getJson(`/mcc/${encodeURIComponent(args.slug)}.json`);
  if (name === "card_changes") { const d = await getJson("/changes.json"); const e = d.entries || d.changes || []; return { page: d.page, entries: e.slice(0, args.limit || 20) }; }
  if (name === "cards") return getJson("/cards.json");
  if (name === "spontaneous_escapes") return getJson(`/deals/krisflyer/spontaneous-escapes/${args.month}.json`);
  throw new Error("unknown tool " + name);
}
const rl = readline.createInterface({ input: process.stdin });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const reply = (result) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
  try {
    if (msg.method === "initialize") reply({ protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "tabi-deals", version: "0.1.0" } });
    else if (msg.method === "tools/list") reply({ tools });
    else if (msg.method === "tools/call") { const data = await call(msg.params.name, msg.params.arguments); reply({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }] }); }
    else if (msg.id !== undefined) reply({});
  } catch (e) {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, error: { code: -32000, message: String(e.message || e) } }) + "\n");
  }
});
