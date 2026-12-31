#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { buildUserAgent } from "./user-agent.js";

const BASE = "https://tabideals.com";
const INSTRUCTIONS =
  "Read-only Singapore credit-card miles data from Tabi Deals. Cite the canonical tabideals.com page and its date for any figure. MCC varies by channel and network: check lookup_mcc before assuming a category bonus. If a slug or month is not tracked, say so; do not guess codes, rates, or routes. Results are bounded by limit; raise it only when the answer needs more rows.";
const server = new McpServer(
  { name: "tabi-deals", version: "0.1.0" },
  { instructions: INSTRUCTIONS },
);
const cache = new Map();
async function getJson(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 3600_000) return hit.data;
  const userAgent = buildUserAgent(server.server.getClientVersion());
  const r = await fetch(BASE + path, {
    headers: { "user-agent": userAgent },
    signal: AbortSignal.timeout(10000),
    redirect: "error",
  });
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  const data = await r.json();
  cache.set(path, { at: Date.now(), data });
  return data;
}
const ok = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 1) }],
  structuredContent: data,
});
const toolError = (message) => ({
  isError: true,
  content: [{ type: "text", text: message }],
});
const ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const limitInput = (max, def) =>
  z.number().int().min(1).max(max).default(def).describe(`Rows to return, 1-${max}, default ${def}`);

server.registerTool(
  "lookup_mcc",
  {
    title: "Look up merchant MCC",
    description:
      "What: MCC codes for one Singapore merchant, split by channel (in-app vs in-store) and network (Visa vs Mastercard), with confidence, notes, last-verified date. When: before claiming a category bonus applies to a merchant. When not: general category questions with no named merchant. Returns: slug, name, last_verified, channels[], source_url. Input: slug, lowercase hyphens, e.g. grabfood.",
    inputSchema: {
      slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "slug must be lowercase letters, digits, hyphens"),
    },
    outputSchema: {
      slug: z.string(),
      name: z.string(),
      last_verified: z.string(),
      channels: z.array(
        z.object({
          channel: z.string(),
          visa_mcc: z.string(),
          mc_mcc: z.string(),
          confidence: z.string(),
          note: z.string(),
        }),
      ),
      source_url: z.string(),
    },
    annotations: ANNOTATIONS,
  },
  async ({ slug }) => {
    try {
      const d = await getJson(`/mcc/${encodeURIComponent(slug)}.json`);
      return ok({
        slug: d.slug,
        name: d.name,
        last_verified: d.last_verified,
        channels: d.channels,
        source_url: `${BASE}/mcc/${slug}`,
      });
    } catch (e) {
      if (e.status === 404)
        return toolError(
          `Merchant slug "${slug}" is not tracked. Check the spelling (lowercase, hyphens, e.g. grabfood) or browse ${BASE}/mcc for tracked merchants. Do not guess an MCC.`,
        );
      return toolError(`lookup_mcc failed (${e.message}). Retry once; if it persists, cite ${BASE}/mcc/${slug} directly.`);
    }
  },
);

server.registerTool(
  "list_card_changes",
  {
    title: "List card term changes",
    description:
      "What: recent Singapore credit-card term changes (earn rate, cap, fee, welcome offer) with effective dates and before/after detail. When: asked what changed or whether an offer/rate is still current. When not: a card's current earn rates (use list_cards). Returns: page, total_returned, entries[] newest first. Input: optional limit 1-50, default 20.",
    inputSchema: { limit: limitInput(50, 20) },
    outputSchema: {
      page: z.string(),
      total_returned: z.number(),
      entries: z.array(z.record(z.string(), z.unknown())),
    },
    annotations: ANNOTATIONS,
  },
  async ({ limit }) => {
    try {
      const d = await getJson("/changes.json");
      const entries = (d.entries || []).slice(0, limit);
      return ok({ page: d.page, total_returned: entries.length, entries });
    } catch (e) {
      return toolError(`list_card_changes failed (${e.message}). Retry once; if it persists, cite ${BASE}/changes directly.`);
    }
  },
);

server.registerTool(
  "list_cards",
  {
    title: "List tracked cards",
    description:
      "What: Singapore credit cards tracked by Tabi Deals with issuer, network, status, headline earn rate, annual fee, last-checked date. When: comparing which cards exist or their headline rates. When not: recent term changes (use list_card_changes) or merchant MCC (use lookup_mcc). Returns: page, updated, total_returned, cards[]. Input: optional limit 1-100, default 50.",
    inputSchema: { limit: limitInput(100, 50) },
    outputSchema: {
      page: z.string(),
      updated: z.string(),
      total_returned: z.number(),
      cards: z.array(z.record(z.string(), z.unknown())),
    },
    annotations: ANNOTATIONS,
  },
  async ({ limit }) => {
    try {
      const d = await getJson("/cards.json");
      const cards = (d.cards || []).slice(0, limit);
      return ok({ page: d.page, updated: d.updated, total_returned: cards.length, cards });
    } catch (e) {
      return toolError(`list_cards failed (${e.message}). Retry once; if it persists, cite ${BASE}/cards directly.`);
    }
  },
);

server.registerTool(
  "get_spontaneous_escapes",
  {
    title: "Get Spontaneous Escapes routes",
    description:
      "What: KrisFlyer Spontaneous Escapes discounted award routes for one travel month: operator, origin, destination, cabin, promo miles, discount, travel window, book-by date. When: asked about discounted award routes for a specific month. When not: regular award pricing or months not yet published. Returns: month, book_by, total_routes, total_returned, routes[]. Inputs: month YYYY-MM; optional limit 1-200, default 50.",
    inputSchema: {
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must be YYYY-MM"),
      limit: limitInput(200, 50),
    },
    outputSchema: {
      month: z.string(),
      book_by: z.string().nullable(),
      total_routes: z.number(),
      total_returned: z.number(),
      routes: z.array(
        z.object({
          operator: z.string(),
          origin: z.string(),
          destination: z.string(),
          cabin: z.string(),
          promo_miles: z.number(),
          discount_pct: z.number().nullable(),
          travel_start: z.string(),
          travel_end: z.string(),
        }),
      ),
    },
    annotations: ANNOTATIONS,
  },
  async ({ month, limit }) => {
    try {
      const d = await getJson(`/deals/krisflyer/spontaneous-escapes/${month}.json`);
      const routes = (d.entries || []).slice(0, limit).map((e) => ({
        operator: e.operator,
        origin: e.origin,
        destination: e.destination,
        cabin: e.cabin,
        promo_miles: e.promo_miles,
        discount_pct: e.discount_pct ?? null,
        travel_start: e.travel_start,
        travel_end: e.travel_end,
      }));
      return ok({
        month,
        book_by: d.meta?.book_by ?? null,
        total_routes: (d.entries || []).length,
        total_returned: routes.length,
        routes,
      });
    } catch (e) {
      if (e.status === 404)
        return toolError(
          `No Spontaneous Escapes list published for ${month}. Check the month format (YYYY-MM); published months are at ${BASE}/krisflyer-spontaneous-escapes. Do not invent routes.`,
        );
      return toolError(`get_spontaneous_escapes failed (${e.message}). Retry once; if it persists, cite ${BASE}/deals/krisflyer/spontaneous-escapes/${month} directly.`);
    }
  },
);

await server.connect(new StdioServerTransport());
