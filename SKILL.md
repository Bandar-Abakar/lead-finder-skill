---
name: market-map
description: Build a buyer, supplier and partner map of business kinds and use it to find rated leads for any business. It covers who needs what you sell, who sells what you need, and who meets your customer at the same moment nearby (a jeweller and a wedding venue). Each business gets a 1-5 potential for every match, from its country and city, recent activity and reachability, plus a one-line "hope" that names real customers. Use for: who needs who, find leads or partners for a business, partnership ideas, B2B prospect lists, outreach targeting, mapping a directory of businesses.
---

# Market map

Turns a list of businesses into "who should talk to whom, and why".

## The model
- **Things** (`data/things.json`): about 130 goods and services, such as `precious-metals`, `packaging` and `trades`. Every kind's `sells` and `needs` use these exact ids, which is what lets matches be found.
- **Moments** (`data/moments.json`): about 60 customer moments, such as `getting-married` and `buying-a-home`. `local: true` means the partners must be near each other.
- **Kinds** (`parts/part-*.json`): `{ kind: { sells, to, needs, moments, hope, partner, skip } }`. `data/kinds-map/` is a ready-made map of 941 common advertiser kinds. Copy it into your `parts/`, then add or adjust kinds.
- **Matches:**
  - **Buyer:** B needs a thing A sells.
  - **Supplier:** the reverse.
  - **Partner:** A and B share a moment, are not the same trade (their top needs differ) and don't sell the same things.
- **Potential 1-5** (`references/HOPES.md`): need strength, distance (city, region or country), recent activity, a verified inbox and size, with caps. Distance only counts for trades done on site and for local moments.

## Setup
Create a folder (`MARKET_DIR`, default `./market`) containing:
- `things.json` and `moments.json`, copied from `data/`
- `parts/`, copied from `data/kinds-map/` or written new (below)
- `businesses.json`: one row per business, `{ k, n, d, kinds: [kind slugs], country, city, region, ads, act, email, emailKind }`. `act` is the number of ads or listings active now. `email` is a verified address, if you have one. `emailKind` is `role` or `personal`.
- optional `kinds.json`: `[{ kind, n }]`, the business count per kind, so big markets rank first.

Run:
- `MARKET_DIR=./market node scripts/market.js` checks the map; it must report 0 unknown things.
- `node scripts/market.js <kind>` shows the buyer and supplier chains for a kind.
- `node scripts/leads.js <domain|key|name> [n]` gives the rated buyers, partners and suppliers for one business.
- Set `MARKET_IMPLIED=marketing,paid-ads,websites` when every business in your list advertises, because that proves those needs. A seller of marketing then treats every business as a real buyer.

## Writing or extending the map
- Do the reasoning with agents, at high reasoning effort. Give about 190 kinds to each agent, with `references/agent-brief.md`, an input file of `[slug, label, count]` and an output `parts/part-N.json`. Validate afterwards: the JSON parses, every slug is present, every id is known, and every hope is 30 words or fewer.
- Retailers don't "sell" what they buy. Only makers, wholesalers and distributors sell raw or wholesale goods.
- Kinds that aren't trades (vague labels, public figures, causes) get `skip: true`, so they are never named.
- To add a thing or moment, add it to `things.json` or `moments.json` first, then use it.
- After a change, check chains for a few kinds of different types and fix the ones that make no sense.

## Using it for outreach
- The hope opens with the recipient's customers and who already has them. Name 3 real businesses rated 5★, or 4★ when there aren't enough, and check each by hand.
- Never use competitor lists or numbers about your own service, and avoid hype (see `references/HOPES.md`).
- Contact people lawfully and politely: role or verified inboxes only, small daily batches, a clear opt-out, and a log of every contact. In health and legal trades, say "refer", never "pay per referral".
