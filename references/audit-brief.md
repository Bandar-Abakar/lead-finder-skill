You are auditing business classifications for an outreach map. Do all reasoning yourself; call no external AI API; spend no money.

Read:
- <MARKET_DIR>/kinds.json — the 941 allowed kind slugs with labels (use ONLY these slugs)
- <MARKET_DIR>/parts/part-*.json — per kind: sells, needs, hope, skip (skip:true = not a real trade)
- your input file (given below): an array of businesses { k, n (name), d (website domain), kinds (current kind slugs, first one is used), txt (their own description/products), au (who their ads target) }

For EACH business decide, from its name, domain, txt and au:
- "kind": the single best slug from kinds.json for what this business actually IS (its trade). Keep the current first kind if it's right. A business named "Dr. X, MD" is not a magazine; an e-commerce store selling shoes is not a "digital creator". If nothing fits well, pick the closest real trade.
- "send": true only if this is a real, specific business that could be a sensible recipient of a B2B email about its buyers/partners: false for individuals with no business (personal pages, public figures, creators without a product), vague catch-alls you cannot place, giant national brands/chains/platforms (e.g. Nordstrom, Temu, Miami Herald, Blue Shield, universities with hundreds of ads), government, political, adult, gambling, or anything sensitive.
- "conf": "high" | "medium" | "low" — how sure you are about kind.

Write ONLY changed or non-sendable entries plus all low-confidence ones to the output file as one JSON object keyed by k: { "<k>": { "kind": "...", "send": true|false, "conf": "...", "why": "<8 words>" } }. Entries where the current first kind is right AND send is true AND conf is high may be omitted. Validate with node: parses, every kind slug exists in kinds.json, every key exists in the input. Reply with only: input count, entries written, how many kinds changed, how many send:false, and 3 example corrections.
