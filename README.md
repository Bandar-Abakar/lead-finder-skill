# market-map: a Claude Code skill

Find out who needs whom in any list of businesses:

- **Buyers**: who needs what you sell. A gold wholesaler's buyers are jewellers and ring makers.
- **Suppliers**: who sells what you need.
- **Partners**: who meets your customer at the same moment, nearby. A ring shop partners with the wedding venue, florist and photographer in its town.

Every match gets a **1-5 potential**, worked out from how strong the need is, how close the two businesses are (same city, region or country), whether the business is active now, and whether it has a verified inbox. Every business kind also gets a short **hope line**: a believable promise that names its real customers, written for outreach.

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

## License

MIT
