#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { buildUserAgent } from "./user-agent.js";

const BASE = "https://tabideals.com";
const server = new McpServer({ name: "tabi-deals", version: "0.1.0" });
const cache = new Map();
async function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 3600_000) return hit.data;
  // clientInfo from the MCP initialize handshake; sanitized in buildUserAgent.
  const userAgent = buildUserAgent(server.server.getClientVersion());
  const r = await fetch(BASE + path, { headers: { "user-agent": userAgent }, signal: AbortSignal.timeout(10000), redirect: "error" });
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  const data = await r.json();
  cache.set(path, { at: Date.now(), data });
  return data;
}
const text = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }] });

server.tool("mcc_lookup", "Returns a Singapore merchant's MCC codes by channel (in-app vs in-store) for Visa and Mastercard, with confidence level, notes, and last-verified date. Input: merchant slug, e.g. grabfood. Use before assuming a category bonus applies.",
  { slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/) },
  async ({ slug }) => text(await getJson(`/mcc/${encodeURIComponent(slug)}.json`)));

server.tool("card_changes", "Returns recent Singapore credit-card term changes: card name, change type (earn rate, cap, fee, welcome offer), effective date, and before/after detail. Optional limit, default 20 entries.",
  { limit: z.number().optional() },
  async ({ limit }) => { const d = await getJson("/changes.json"); return text({ page: d.page, entries: (d.entries || []).slice(0, limit || 20) }); });

server.tool("cards", "Returns Singapore credit cards tracked by Tabi Deals with issuer, card network, and headline miles/cashback earn rates. No parameters.", {},
  async () => text(await getJson("/cards.json")));

server.tool("spontaneous_escapes", "Returns KrisFlyer Spontaneous Escapes discounted award routes for one month (YYYY-MM): origin, destination, cabin, and miles required. Errors if that month is not published.",
  { month: z.string().regex(/^\d{4}-\d{2}$/) },
  async ({ month }) => text(await getJson(`/deals/krisflyer/spontaneous-escapes/${month}.json`)));

await server.connect(new StdioServerTransport());
