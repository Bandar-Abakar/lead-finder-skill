# market-map: a Claude Code skill

Find out who needs whom in any list of businesses:

- **Buyers**: who needs what you sell. A gold wholesaler's buyers are jewellers and ring makers.
- **Suppliers**: who sells what you need.
- **Partners**: who meets your customer at the same moment, nearby. A ring shop partners with the wedding venue, florist and photographer in its town.

Every match gets a **1-5 rating**, split into **fit** (is it the right business: need and distance) and **timing** (is now the moment: newest ad, new advertiser, momentum). It also gets a **proof** level from the business's own words, so a message only names businesses the data really supports.

Every business kind gets a short **hope line**: a believable promise that names its real customers.

`--batch` picks outreach senders and grades the list A-F. `--qa` checks email drafts against copy rules.

## Install

```bash
git clone https://github.com/Bandar-Abakar/market-map-skill ~/.claude/skills/market-map
```

Claude Code picks the skill up automatically. To use it in a single project only, clone it into that project's `.claude/skills/market-map` instead.

## Try the demo

```bash
cd ~/.claude/skills/market-map
MARKET_DIR=examples/market MARKET_IMPLIED=marketing,paid-ads,websites node scripts/leads.js example-rings.test
```

The demo businesses are made up.

## What's inside

| Path | What |
|---|---|
| `SKILL.md` | How Claude uses the skill |
| `data/things.json` | About 130 goods and services used for matching |
| `data/moments.json` | About 60 customer moments (getting married, buying a home…) used for partners |
| `data/kinds-map/` | A ready-made map of 941 common advertiser kinds: what each sells and needs, its moments, its hope line and a partner idea |
| `references/HOPES.md` | Style guide for hope lines and partner notes, and the 1-5 rubric |
| `references/agent-brief.md` | The brief for agents that map new kinds |
| `scripts/market.js` | Join and check the map, and show buyer and supplier chains |
| `scripts/leads.js` | Rated buyers, partners and suppliers for one business |

You need Node 18 or newer. There are no dependencies.

## Credits

Some ideas are adapted, as ideas only with no copied text, from open-source go-to-market skills:
- separate fit and urgency scores, and treating missing data as unknown (saberapp/skills, borghei/Claude-Skills)
- a list grade before sending, and copy rules (growthenginenowoslawski/coldoutboundskills)
- recency weighting (Cold-IQ)
- the swap test and lead confidence (coreyhaines31/marketingskills)
- suppression before outreach (ericosiu/ai-marketing-skills)

## License

MIT
