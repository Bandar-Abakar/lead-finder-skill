# Lead Finder, by LeadLibrary: a Claude skill

Ask Claude "find customers for my business" and it will:

1. **Ask a few questions** about your business: what you sell, your best customers, where you serve.
2. **Save your profile** to your LeadLibrary account, only if you say yes. You can view, change or delete it by asking Claude, or in My business on lead-library.com.
3. **Work out who to target** from a map of 941 kinds of business: your customers, suppliers, competitors and partners.
4. **Find real businesses** in those trades that are advertising right now, rated 1-5 on fit, timing and proof, using the [LeadLibrary](https://lead-library.com) connector.
5. **Write the outreach emails with you**, which you send from your own mailbox after you approve them.
6. **Set up a weekly agent** that repeats this for new advertisers and brings you drafts to approve.

Without the connector, the map still works on its own: `node scripts/market.js --sells booking-software` lists the trades that buy what you sell, and you can rate your own list of businesses (see `references/own-list.md`).

## Connect LeadLibrary

Free with a LeadLibrary account: add it at https://lead-library.com/ai and sign in with Google. A free account saves your profile, finds the right trades and runs a small search (100 businesses a day). Emails and phone numbers come with Pro ($2.99 a month) or Pro + AI ($10).

## Install

```bash
git clone https://github.com/Bandar-Abakar/lead-finder-skill ~/.claude/skills/lead-finder
```

Claude Code picks the skill up automatically. To use it in a single project only, clone it into that project's `.claude/skills/lead-finder` instead.

## Try the demo

```bash
cd ~/.claude/skills/lead-finder
MARKET_DIR=examples/market MARKET_IMPLIED=marketing,paid-ads,websites node scripts/leads.js example-rings.test
```

The demo businesses are made up.

## What's inside

| Path | What |
|---|---|
| `SKILL.md` | How Claude uses the skill |
| `references/own-list.md` | Using your own list of businesses: setup, batches, accuracy reviews, extending the map |
| `data/kinds.json` | How many businesses each kind has, so big markets rank first |
| `data/things.json` | About 130 goods and services used for matching |
| `data/moments.json` | About 60 customer moments (getting married, buying a home…) used for partners |
| `data/kinds-map/` | A ready-made map of 941 common advertiser kinds: what each sells and needs, its moments, its hope line and a partner idea |
| `references/HOPES.md` | Style guide for hope lines and partner notes, and the 1-5 rubric |
| `references/agent-brief.md` | The brief for agents that map new kinds |
| `scripts/market.js` | Join and check the map, buyer and supplier chains, `--things` and `--sells` |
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
