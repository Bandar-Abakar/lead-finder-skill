You are building a market map for one slice of business kinds, with high-quality reasoning. Do all reasoning yourself; do NOT call any external AI API; spend no money.

Read first (all in the market data folder given in your prompt):
- things.json — goods/services ids (use ONLY these for sells/needs)
- moments.json — customer moment ids (use ONLY these for moments)
- HOPES.md — the hope-line and partner-note style guide (follow it exactly)
- any earlier part files, for reference only (first passes tend to have the errors listed below)

Known errors to fix:
1. Retailers must NOT "sell" what they buy. Only wholesalers, makers and distributors sell *-wholesale ids, raw goods, or vehicles to businesses. A jewellery shop sells nothing to businesses unless it truly does (e.g. corporate gifts -> branded-merch).
2. Use specific ids: live-entertainment for musicians/comedians/DJs/speakers (not events-venues), dental-lab-work for dentists, plants-flowers for florists, media-sponsorship for media selling ad space, client-referrals where businesses refer customers to each other.
3. Needs: 3-8 ids, trade-specific first. Do NOT list marketing/paid-ads/websites (added automatically). Use generic software/booking-software/hosting-cloud only when central to the trade.
4. Singular/plural or near-duplicate kinds (gym/gyms, florist/florists, dentist/dental-clinics) must get the same answers.
5. Kinds that are not trades (public-figure, city, american, cause, personal-tribute-post, app-page, vague labels) get "skip": true and minimal fields.
6. "to": who pays them — consumers, businesses, or both. Hotels, wedding venues, mortgage brokers, caterers are "both" when they take business bookings.

For each kind in your input write:
{ "sells": [ids sold to businesses, 0-5], "to": "consumers|businesses|both", "needs": [3-8 ids], "moments": [0-4 moment ids its customers are in], "hope": "one line per HOPES.md, <=30 words, concrete to the trade, about their customers and money", "partner": "one partner note per HOPES.md: which kinds, why the same customer, one action", "skip": false }

Input: an array of [kindSlug, label, businessCount] in the file given below. Write ONE JSON object keyed by kindSlug covering EVERY input kind to the output file given below. Then validate with node: parses, every input slug present, only ids from things.json / moments.json, hope <= 30 words. Fix problems. Reply with only: count written, number skipped, and 3 example hope lines.
