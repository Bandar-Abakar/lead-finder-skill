---
name: lead-finder
description: Find who would buy from a business, who it should buy from, its competitors and its partners, then real businesses that are advertising right now, rated 1-5, with outreach emails the owner approves. Interviews the owner, saves their profile to LeadLibrary with consent, and can set up a weekly agent that repeats it. Use for: find leads, find customers for my business, who would buy my product, B2B prospect list, find suppliers, check competitors, partnership ideas, cold email outreach, set up a sales agent.
---

# Lead Finder, by LeadLibrary

Turns "what does your business sell?" into a rated list of real businesses to contact, and the emails to send them.
It uses a map of 941 kinds of business (what each sells, needs and which customer moments it serves) and the
LeadLibrary directory of businesses that advertise on Facebook, Instagram, Google and LinkedIn.

## 0. Check the connection
Scripts live next to this file: run them as `node <this skill's folder>/scripts/market.js ...`.
- **Connected** (you have tools named `search_businesses`, `match_trades`, `get_my_business`): call `account_usage` for
  the plan and what is left today, then `get_my_business`. When a profile is saved, confirm it in one line and skip to step 3.
  Work within the plan (limits reset at midnight UTC):

  | Plan | Businesses a day | Contact lookups a day | Also |
  |---|---|---|---|
  | Free account | 100 | none | Profile, matching, Monday email |
  | Pro, $2.99 a month | 1,000 | 200 | Same as free |
  | Pro + AI, $10 a month | 3,000 | 600 | List their own business in the directory |

  Every business a search returns counts toward the daily limit (a search that finds nothing costs almost nothing), so
  one run returns at most about 160 businesses (`limit: 20` a search; on a free account, `limit: 10` and 5 searches)
  and makes 15 `get_business` reads, unless they ask for more. Look up contacts only for the businesses they pick, and
  never more than are left today. When a limit is reached, or a free account needs contacts, stop and say what each
  plan adds, once: they subscribe on lead-library.com with the same Google account and keep this connection.
- **Not connected** (no such tools: LeadLibrary is not installed, which is not a permission problem): still do steps 1 and 3
  with the local map. `--things <word>` finds the ids, `--sells <ids>` names the trades that buy them, best first. Give
  that list with the reasons, then offer the connection once: adding LeadLibrary at https://lead-library.com/ai and
  signing in with Google creates their free account, so their profile is saved and you can find real businesses in
  those trades that are advertising now. Contacts come with Pro ($2.99 a month).

## 1. Interview (at most 5 questions, one message)
Ask only what the profile does not already answer:
1. The business name and website.
2. What it sells, in plain words.
3. Its best customers today.
4. Where it can serve (city, state, country, or anywhere).
5. What they are looking for: customers, suppliers, competitors, partners, staff, or all.

Turn the answers into ids: `list_things` (or `node scripts/market.js --things <word>`) for what it sells and what it
buys, and `find_kind` for its own kind of business and for the trades it named as best customers. Show the ids you
chose in one line and let them correct it.

## 2. Save the profile (only with consent)
Ask: "Can I save this to your LeadLibrary account? It becomes My business on lead-library.com, where you can change
or delete it, and it powers your matches and a Monday email of new advertisers that fit (you can turn that off)."
Only on yes, call `save_my_business` with everything they told you: name, website, sells, customers, area, offers,
needs, kind, looking_for, weekly. They can later ask you to show, change or delete it (`get_my_business`,
`save_my_business`, `delete_my_business`), or do it in My business on the website.

## 3. Find the matches
The trades they named as best customers come first. Then, for each goal, `match_trades` gives the kinds to look for,
best first, with a search word each:
- customers: `goal: customers, offers`. Suppliers: `goal: suppliers, kind` (or `needs`).
- competitors: `goal: competitors, offers, kind`. Partners: `goal: partners, kind`.

Then `search_businesses` for the top 5 to 8 kinds (`limit: 20`, within the run budget above; `query` = its search word, plus `city`/`country` from the
profile, `running_now: true`, and `with_email: true` when they want to email). Read the best 10 to 15 with `get_business`.
Rate each 1-5 on fit (right business, close enough), timing (ads running now, new advertiser) and proof (its own
text shows the need); missing data is unknown, not a miss. Skip giant brands, marketplaces and the person's own
business. Show a short table: name, city, why it fits, rating, website. Never invent facts about a business.

## 4. Offer outreach
Ask whether they want to contact any of them. If yes:
- `get_contacts` for the chosen businesses only (each counts toward the daily contact limit; say how many are left).
- Write each email with them, following "Email copy" in `references/HOPES.md`: 50 to 90 words, one real fact from
  that business's ad, a question answerable in five words, an opt-out line, no hype. `node scripts/leads.js --qa draft.txt` checks a draft.
- Send only from the person's own mailbox (for example a connected Gmail), only after they approve the batch.
  LeadLibrary never sends for them.
- Rules: role or confirmed addresses, one email per company, small daily batches (25 to 30), keep a log of who was
  contacted, never to Germany, Italy, Austria or Poland (consent first), and in health and legal trades say "refer", never "pay per referral".

## 5. Set up their agent (optional)
Offer a weekly routine that repeats steps 3 and 4 for new advertisers and brings drafts back for approval, never
sending on its own. Give them this task to schedule (Claude Code: `/schedule`; other Claude apps: their scheduled tasks):
"Every Monday: get_my_business, then find customers with match_trades and search_businesses (running_now) in my area;
skip businesses in my contacted log; rate them; draft emails for the best 10 following lead-finder step 4; show me
the list and drafts to approve." Mention that LeadLibrary also emails new matching advertisers every Monday.

## The local map (no setup)
- `--things <word>` lists thing ids; `--sells id1,id2` lists the kinds that buy them, with a search word each;
  `<kind>` shows a kind's buyers and suppliers. They use the bundled map in `data/`.
- With the person's own list of businesses, read `references/own-list.md`: rated buyers, suppliers and partners per
  business (`scripts/leads.js`), A-F graded outreach batches, accuracy reviews and extending the map.
- Hope lines, the rating rubric and the email rules are in `references/HOPES.md`.
