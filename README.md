# Tabi Deals — Singapore Miles & MCC Tools

This is a read-only MCP server and Agent Skill for people and AI agents
answering Singapore credit-card questions: what MCC a Singapore merchant
codes as, which card earns most for a spend, what changed in card terms,
and which KrisFlyer Spontaneous Escapes routes are discounted this month.
Data comes from Tabi Deals (https://tabideals.com?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp), a bilingual EN/ZH
Singapore card and miles utility checked against issuer sources.
中文版：https://tabideals.com/zh?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp

## Install

```sh
npx -y @tabideals/sg-miles-mcp
```

Or declare it in your MCP host config:

```json
{ "mcpServers": { "tabi-deals": { "command": "npx", "args": ["-y", "@tabideals/sg-miles-mcp"] } } }
```

No API key. The server only reads public JSON from tabideals.com.

Or skip the install — the same four tools are served remotely over
Streamable HTTP, read-only, no auth:

```json
{ "mcpServers": { "tabi-deals": { "url": "https://tabideals.com/mcp" } } }
```

## Tools

| Tool | Parameters | Returns |
| --- | --- | --- |
| `lookup_mcc` | `slug` (e.g. `grabfood`) | Per-channel Visa/Mastercard MCC, confidence, notes, last-verified date |
| `list_card_changes` | `limit` (optional) | Recent card term changes with effective dates and before/after detail |
| `list_cards` | none | Tracked Singapore cards with issuer, network, headline earn rates |
| `get_spontaneous_escapes` | `month` (`YYYY-MM`) | Discounted award routes with miles per cabin |

## Skill

`skills/singapore-miles/SKILL.md` guides an agent through the same data
with or without the MCP server: when to use it, tool reference, data
boundaries, and failure handling.

## For AI agents

- Machine-readable overview: https://tabideals.com/llms.txt
- Full text: https://tabideals.com/llms-full.txt
- Agent guide: https://tabideals.com/for-agents?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp
- MCC lookup: https://tabideals.com/mcc?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp
- Card changes: https://tabideals.com/changes?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp
- Which card: https://tabideals.com/cards/which-card?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp

A small MCC sample is in `data/mcc-sample.json`. The full, current dataset
lives on the site; please link back when citing. Figures are snapshots —
verify against the issuer before large spends.

## Licence

Code and sample data in this repo: MIT. Site content: see https://tabideals.com/for-agents?utm_source=github&utm_medium=referral&utm_campaign=sg_miles_mcp
