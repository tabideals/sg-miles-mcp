---
name: singapore-miles
description: Use for Singapore credit-card and KrisFlyer miles questions — a merchant's MCC code, which card earns most for a spend, recent card term changes or devaluations, and KrisFlyer Spontaneous Escapes routes — via Tabi Deals tools and pages.
---

# Singapore Miles Lookup

Tabi Deals (https://tabideals.com) is a bilingual EN/ZH Singapore credit-card
and KrisFlyer miles utility. Figures are checked against issuer pages and
terms documents. Chinese pages live under https://tabideals.com/zh .

## When to use

- "What MCC does merchant X code as in Singapore?" — before assuming a
  category bonus applies.
- "Which Singapore card earns most for dining / online / overseas spend?"
- "Did card X change its earn rate, cap, fee, or welcome offer recently?"
- "What are this month's KrisFlyer Spontaneous Escapes routes and miles?"

Not for: non-Singapore cards, personal account balances, or booking flights.

## MCP tool quick reference

If the `tabi-deals` MCP server is connected, prefer these read-only tools
over fetching pages. All return JSON text.

| Tool | Parameters | Returns |
| --- | --- | --- |
| `lookup_mcc` | `slug` (lowercase, hyphens, e.g. `grabfood`) | Merchant name, aliases, last-verified date, and per-channel Visa/Mastercard MCC with confidence and notes |
| `list_card_changes` | `limit` (optional, default 20) | Recent card term changes: card, change type, effective date, before/after detail, source |
| `list_cards` | none | Tracked Singapore cards with issuer, network, and headline earn rates |
| `get_spontaneous_escapes` | `month` (`YYYY-MM`) | That month's Spontaneous Escapes routes with discounted miles per cabin |

Without the MCP server, use the public pages instead:
MCC https://tabideals.com/mcc · changes https://tabideals.com/changes ·
which card https://tabideals.com/cards/which-card ·
Spontaneous Escapes https://tabideals.com/krisflyer-spontaneous-escapes ·
machine-readable overview https://tabideals.com/llms.txt

## Data calibre and boundaries

- Region is Singapore-issued cards and Singapore merchant coding. MCC can
  differ by network (Visa vs Mastercard) and channel (in-app vs in-store);
  quote the split when the result shows one.
- MCC entries carry a confidence level and a last-verified date. A
  "reported" entry is not issuer-confirmed — say so, and suggest a small
  test transaction before a large spend.
- Earn rates, caps, and fees change. Every result is a snapshot; check its
  date and verify against the issuer before large spends or applications.
- Spontaneous Escapes availability is not guaranteed by listing a route;
  seats are capacity-controlled by the airline.

## On failure

- Unknown merchant slug returns an HTTP error: search
  https://tabideals.com/mcc for the correct slug instead of guessing MCCs.
- A month with no published Spontaneous Escapes list errors the same way:
  check the archive page for the latest published month.
- Never invent an MCC, earn rate, or miles figure. If no tool or page
  answers, say the data is not available and link the closest page.

## Example

Question: "Does GrabFood count as dining for my card bonus in Singapore?"

Call `lookup_mcc` with `{"slug": "grabfood"}`. It returns MCC 5499 on both
Visa and Mastercard for in-app delivery (verified, with a note that food
delivery is not dining and some processors report differently). Answer:
no — it codes 5499, not a dining MCC, so a dining bonus likely does not
apply; cite https://tabideals.com/mcc/grabfood and its verified date.

Always cite the specific page URL and its date, not just the homepage.
