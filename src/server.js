#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE = "https://tabideals.com";
const cache = new Map();
async function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 3600_000) return hit.data;
  const r = await fetch(BASE + path, { headers: { "user-agent": "sg-miles-mcp/0.2" }, signal: AbortSignal.timeout(10000), redirect: "error" });
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  const data = await r.json();
  cache.set(path, { at: Date.now(), data });
  return data;
}
const text = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }] });

const server = new McpServer({ name: "tabi-deals", version: "0.2.0" });

server.tool("mcc_lookup", "Look up a Singapore merchant's MCC by slug (e.g. grabfood). Visa/Mastercard MCC by channel with confidence.",
  { slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/) },
  async ({ slug }) => text(await getJson(`/mcc/${encodeURIComponent(slug)}.json`)));

server.tool("card_changes", "Recent Singapore credit-card term changes from the Tabi ledger.",
  { limit: z.number().optional() },
  async ({ limit }) => { const d = await getJson("/changes.json"); return text({ page: d.page, entries: (d.entries || []).slice(0, limit || 20) }); });

server.tool("cards", "Singapore credit cards tracked by Tabi Deals with earn rates.", {},
  async () => text(await getJson("/cards.json")));

server.tool("spontaneous_escapes", "KrisFlyer Spontaneous Escapes routes for a month YYYY-MM.",
  { month: z.string().regex(/^\d{4}-\d{2}$/) },
  async ({ month }) => text(await getJson(`/deals/krisflyer/spontaneous-escapes/${month}.json`)));

await server.connect(new StdioServerTransport());
