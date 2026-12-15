# Hopes, partner notes and match potential

How to write the one line each kind of business gets, the partner notes under it, and the 1-5 score for a single match. Inputs: `map.json` (sells / needs), `moments.json` (who shares a customer), `things.json`.

## The hope line

One line that tells the owner where their next customers are and who already has them. It is a promise about their trade, so it must be one they would believe from a stranger.

Rules
1. Under 30 words, one or two short sentences, plain words. Address the owner as "you".
2. Name their customer the way they would ("engaged couples", "landlords", "practice managers"), never "leads", "prospects" or "clients in your niche".
3. Name one to three other kinds of business by trade ("venues and photographers"). They must come from the map: a buyer kind, a supplier kind, or a kind in the same moment.
4. Say what changes hands: jobs, bookings, orders, referrals, contracts, shelf space. Money in the owner's terms, never a figure.
5. Say why now, using a fact we actually hold: these businesses are advertising, so they are spending to win the same customer or to grow.
6. Local trades get "near you" or "in your area". Online and shipped trades do not.
7. Pick one angle and stay on it:
   - **Buyer** (the kind sells to businesses): who needs what you sell.
   - **Partner** (the kind sells to consumers): who meets your customer before you do.
   - **Supplier** only when it saves real money or fixes a known headache for that trade. It is never the lead angle for a kind that has buyers or partners.
8. Order: their customer or buyer, then who has them, then what to do about it.

Never
- Numbers about your own directory or service (how many businesses, ads, countries), or any made-up figure or percentage.
- Other businesses of the same kind. A dentist does not care about other dentists.
- Hype: unlock, skyrocket, boost, supercharge, game-changing, explode, effortless, guaranteed, secret, 10x, revolutionise, leverage, synergy.
- Promises of results ("you will get", "guaranteed bookings"). Use "could", "are already", "ask".
- Marketing services as the hope. Every kind needs ads; that is not news to them.
- Vague partners ("local businesses", "companies in your industry").

Test before keeping a line: would the owner nod at the first six words, and could they act on it this week with one phone call?

## Eight worked examples

| Kind | Angle | Hope |
|---|---|---|
| `steel-supply` (B2B supplier) | Buyer | Fabricators, metal-building firms and commercial contractors in your region are advertising for new work, and every job they win needs steel. Quote them before the order goes elsewhere. |
| `commercial-cleaning-company` (B2B service) | Buyer | Dental clinics, gyms and offices near you are paying to bring more people through the door, and busier premises need cleaning more often. Offer them a contract now. |
| `roofing-contractor` (local service) | Partner | Homeowners call solar installers, insurance agents and estate agents near you before they call a roofer. Agree a referral with them and hear about the job first. |
| `moving-company` (local service) | Partner | Every home sold near you needs a mover within weeks. Local estate agents and mortgage brokers know the dates first, so ask to be the mover they recommend. |
| `engagement-rings` (consumer shop) | Partner | Couples who buy a ring book a venue and a photographer next. Team up with the ones near you and send each other couples in both directions. |
| `pet-store` (consumer shop) | Partner | New pet owners visit a vet and a trainer in their first month. Vets and dog trainers near you can send them to your shop for everything else. |
| `physical-therapist` (clinic) | Partner | Injured people see a chiropractor, an orthopaedic surgeon or an injury lawyer before they look for physiotherapy. Those practices near you can refer patients straight to you. |
| `skincare-brand` (online brand) | Buyer + partner | Spas, salons and aesthetic clinics are advertising to the women who buy your products. Get stocked on their shelves, or have them recommend you after every treatment. |

A supplier-angle line, for use only as the second line: `restaurant` — "Butchers, produce farms and kitchen-equipment dealers near you are advertising for trade accounts, so this is a good week to ask for better terms."

## Partner notes

A partner is a business of another kind that serves the same customer in the same moment (`moments.json`). It is not a buyer, a supplier or a competitor. Each note has three parts and stays under 40 words.

1. **Who**: the kind, by trade name, plus "near you" when the moment is `local: true`.
2. **Why the same customer**: name the moment and the order. Who sees the customer first matters, because the earlier business holds the referral. "Couples book the venue before the photographer."
3. **What to do together**: one action, chosen from:
   - **Referral swap**: each recommends the other; use when both are services and neither sells the other's work. The default.
   - **Bundle**: one price or package for both; use when the customer buys both within days (venue + caterer, gym + nutritionist).
   - **Shared event**: open day, workshop, pop-up; use when one has premises and footfall and the other has expertise (pet store + dog trainer, garden centre + landscape designer).
   - **Co-marketing**: shared ad, joint email, guide or giveaway; use for online brands and for moments with `local: false`.
   - **Preferred-supplier list**: a place on the list the earlier business hands out (venue, estate agent, school, hospital discharge team).

Pattern: `<Who> — <why the same customer>. <What to do>.`

- Wedding photographer → venue: "Wedding venues near you — couples book the venue first and ask it who to hire. Ask for a place on its recommended-suppliers list and offer the venue free photos of its rooms."
- Mortgage broker → estate agent: "Estate agents near you — every buyer they show a house to needs a loan agreed first. Swap referrals: you send buyers ready to view, they send buyers who need finance."
- Gym → nutritionist: "Nutritionists near you — people who join a gym to lose weight want an eating plan in the same week. Bundle a first consultation with new memberships."
- Language-learning app → immigration lawyer: "Immigration law firms — their clients are about to move and must learn the language. Co-market: a discount code in the firm's welcome pack, a link to the firm in your app."

Rules: at most three partner notes per business; never two partners of the same kind; in health and legal trades say "refer" or "recommend", never "pay per referral" (fee-splitting is restricted for those professions); only suggest a partner earlier in the moment or level with it, since a later one has nothing to send.

## Potential: scoring one match, 1 to 5

A match is business A (receives the message) and business B (the buyer, supplier or partner we name). Score it from five facts already in the data.

| Fact | Value | Points |
|---|---|---|
| **Need strength** | B's need for what A sells is in B's top 3 needs; or A and B are both named in the same moment's examples | 3 |
| | Listed need (position 4+); or kinds only share a moment through a looser kind | 2 |
| | Implied need (added by `loadMap`: marketing, paid-ads, websites) | 1 |
| **Distance** | Same city | 3 |
| | Same region (state, province, county) | 2 |
| | Same country | 1 |
| | Different country | 0 |
| **Recent ads** | B has an ad running in the last 30 days | 1 |
| **Verified email** | B has a confirmed or role inbox | 1 |
| **Ad count** | B has 3 to 200 ads on record (a real budget, still small enough for the owner to answer) | 1 |

Distance is forgiven when place does not matter: if the thing matched is shipped or delivered online (software, wholesale goods, marketing, finance, training) or the moment has `local: false`, score distance as 3 for the same country and 2 for a different country.

Add the points (0 to 9), then:

| Points | Potential | Meaning |
|---|---|---|
| 8-9 | 5 | Name this business in the message |
| 6-7 | 4 | Good; use to fill the list |
| 4-5 | 3 | Show on the page, not in the email |
| 2-3 | 2 | Weak; only if nothing better |
| 0-1 | 1 | Do not show |

Caps, applied after the sum:
- Implied need: never above 2. Everyone needs marketing, so it proves nothing.
- No verified email: never above 4. The owner cannot reach them easily.
- Local match (a trade done on site, or a moment with `local: true`) in a different country: 1. In the same country but a different region: never above 2.
- No ad in the last 90 days: never above 3. They may have stopped trading or stopped spending.
- Over 200 ads: never above 4 for a small sender. A chain's buying is not decided by the person who reads the email.

Ties: prefer a business-to-business buyer over a consumer-side partner (an order is worth more than a referral), then the nearer one, then the one with the more recent ad.

Worked: a commercial cleaner in Leeds and a Leeds dental clinic that lists `cleaning-services` fourth, advertised last week, has a role inbox and 12 ads: 2 + 3 + 1 + 1 + 1 = 8, potential 5. The same clinic in Glasgow: local trade, different region, capped at 2.

## Fit, timing and proof (shown with every match)

- **Fit 1-5**: the right business. Need strength plus distance, plus 1 when partner ads speak to the same audience (two or more shared audience words, such as "engaged couples").
- **Timing 1-5**: whether now is the moment. The newest ad is this week 5, this month 4, this quarter 3, older 2, unknown 1. Add 1 for a new advertiser (first ad under 60 days old: setting up and choosing suppliers now). Add 1 for momentum (3+ ads, most of them running now). A perfect fit with timing 2 is worth a page mention, not an email.
- **Proof**: high when the business's own description or products mention the matched thing or moment. Medium when its text doesn't mention it. Low when we only know its kind. For generic needs (marketing, ads, websites), an ad running now is the proof. **Only high-proof businesses are named in a message.**
- **Missing data is not a miss.** A blank city means "can't tell", not "far away". It caps a local match at 3 (shown, not named) instead of dropping it.
- **Never named:** chains and platforms (over 200 ads, department stores, marketplaces), businesses in another country (except as suppliers), anyone already contacted or on the do-not-contact list, and the sender's own trade under another name.

## Email copy (check every draft with `node scripts/leads.js --qa <file>`)

1. 50-90 words in the body. Three sentences about them for every one about us.
2. Start with the hope. Then name the three proven businesses with one plain fact each ("put up a new ad on 8 December"). Never invent a fact; every named fact must come from their own ad.
3. Make a reply possible in five words or fewer: end with a yes/no question, or a numbered choice ("reply 1 for buyers, 2 for partners").
4. **Swap test:** put another kind's name into the email. If it still reads fine, it is too generic, so rewrite it.
5. No numbers about our own directory, no hype words, no em dashes, no fake "Re:" or "Fwd:" subjects, and no open or click tracking.
6. A one-time-email line with a "no thanks" opt-out. One email per business per campaign, never to more than one inbox at the same website.
7. One idea per email: buyers or partners, not both.
8. Health and legal trades: "recommend" or "refer", never "pay per referral". Never single out a trait like a health condition or financial trouble.
9. Never send to senders in consent-first countries (DE, IT, AT, PL). In the UK, write only to companies, never to sole traders.

## Before a batch goes out

`node scripts/leads.js --batch 25` picks the senders and writes `<MARKET_DIR>/outreach/batch-<date>.json` with an A-F grade:
- 50% of the grade is senders with three proven names, 30% is all of them rated 5★, 10% is one per website, and 10% is no consent-first countries.
- Below C: do not send.
- The owner reviews the batch, wording included, before anything is sent.

**Calibration:** for the first batches, the owner marks every named match good or bad. Change the map or the caps until two batches in a row need no corrections. Once replies come in, compare them with the ratings and reweight.
