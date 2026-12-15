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
- **Every match gets four scores** (`references/HOPES.md`):
  - **Rating 1-5**, plus **fit** (the right business) and **timing** (now is the moment). Timing comes from the newest ad, whether the business is a new advertiser, and momentum (most of its ads running now).
  - **Proof**: does the business's own text mention the matched thing? Only high-proof businesses are named in a message.
  - Missing data counts as "unknown", never as a miss.
  - Chains, competitors, other countries (except suppliers) and anyone suppressed are never named.

## Setup
Create a folder (`MARKET_DIR`, default `./market`) containing:
- `things.json` and `moments.json`, copied from `data/`
- `parts/`, copied from `data/kinds-map/` or written new (below)
- `businesses.json`: one row per business, `{ k, n, d, kinds: [kind slugs], country, city, region, ads, act, email, emailKind }`. `act` is the number of ads or listings active now. `email` is a verified address, if you have one. `emailKind` is `role` or `personal`.
- Add `first` and `last` (dates of the oldest and newest ad or listing), `au` (who its ads speak to) and `txt` (its own description and products) for timing, proof and audience overlap.
- optional `kinds.json`: `[{ kind, n }]`, the business count per kind, so big markets rank first.
- optional `suppress.json`: `{ sent: [{email}], doNotContact: [email or domain] }`. These are never named and never picked as senders.

Run:
- `MARKET_DIR=./market node scripts/market.js` checks the map; it must report 0 unknown things.
- `node scripts/market.js <kind>` shows the buyer and supplier chains for a kind.
- `node scripts/leads.js <domain|key|name> [n]` gives the rated buyers, partners and suppliers for one business, with fit, timing and proof.
- `node scripts/leads.js --batch 25` picks outreach senders with 3+ proven 4-5★ matches and grades the list A-F. Below C, don't send.
- `node scripts/leads.js --qa draft.txt` checks an email draft: 50-90 words, a question, an opt-out, no hype, no em dashes, no numbers about you.
- Set `MARKET_IMPLIED=marketing,paid-ads,websites` when every business in your list advertises, because that proves those needs. A seller of marketing then treats every business as a real buyer.

## Writing or extending the map
- Do the reasoning with agents, at high reasoning effort. Give about 190 kinds to each agent, with `references/agent-brief.md`, an input file of `[slug, label, count]` and an output `parts/part-N.json`. Validate afterwards: the JSON parses, every slug is present, every id is known, and every hope is 30 words or fewer.
- Retailers don't "sell" what they buy. Only makers, wholesalers and distributors sell raw or wholesale goods.
- Kinds that aren't trades (vague labels, public figures, causes) get `skip: true`, so they are never named.
- To add a thing or moment, add it to `things.json` or `moments.json` first, then use it.
- After a change, check chains for a few kinds of different types and fix the ones that make no sense.

## Accuracy reviews (do these before outreach)
Business data is noisy. In our first real run, about 80% of possible senders had a missing or wrong kind, and about 40% of the pairings a batch used were nonsense. Two agent reviews fix this. Use high-reasoning agents with no paid API.
- **Audit senders:** every business that could receive an email is read once, using `references/audit-brief.md` at about 860 per agent, giving `fixes/senders-N.json`. Each gets the right kind, plus `send: false` for individuals, chains, sensitive and vague businesses. Add the reviewed keys to `audited.json`; only audited businesses become senders.
- **Judge pairings:** `node scripts/leads.js --pairs 400` lists the type-to-type pairings a batch would use that nobody has judged yet. Judge them with `references/pairs-brief.md`, at about 1,200 per agent, giving `fixes/pairs-N.json`. Bad pairings are dropped, and only good ones are named.
- **Built-in safeguards:**
  - Loose links (staff training, referrals, broad moments) never justify a name on their own.
  - Businesses with no kind get one guessed from their own words. A guessed kind is never a sender, and is named only with high proof.
  - A page name that doesn't match the website shows the website instead.
  - Named businesses are near the sender.
  - Nobody is named in more than two emails per batch.

## Using it for outreach
- The email opens with the hope: the recipient's customers and who already has them. Then name the 3 proven businesses from the batch, each with one real fact from its own ad. End with a question that can be answered in five words or fewer. Follow "Email copy" in `references/HOPES.md`, including the swap test.
- Calibrate first: a person marks the named matches good or bad. Adjust the map or the caps until two batches in a row need no corrections.
- Contact people lawfully and politely: role or verified inboxes only, small daily batches, a clear opt-out, one inbox per website, and a log of every contact.
  - Never send to consent-first countries (DE, IT, AT, PL), or to UK sole traders.
  - In health and legal trades, say "refer", never "pay per referral".
