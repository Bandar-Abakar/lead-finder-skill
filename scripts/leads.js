// Leads for one business from the market map: buyers (they need what it sells), suppliers (they sell
// what it needs) and partners (they serve the same customer moment, nearby when the moment is local).
// Every match gets fit (is it the right business) and timing (is now the moment), each 1-5, a combined
// rating 1-5, and a proof level from the business's own text. See references/HOPES.md.
// Input: <MARKET_DIR>/businesses.json, one row per business:
//   { k, n, d, kinds: [kind slugs], country, city, region, ads, act, first, last, email, emailKind: 'role'|'personal'|null, au, txt }
//   (first/last: ISO dates of the oldest and newest ad or listing; au: who its ads speak to; txt: its own description and products)
// Optional <MARKET_DIR>/suppress.json: { "sent": [{ "email" }], "doNotContact": ["email or domain"] }: never named, never a sender.
//   MARKET_DIR=./market node leads.js <domain|key|name> [n]   best matches for one business
//   MARKET_DIR=./market node leads.js --batch [n]             pick n outreach senders with strong, proven matches; grade the list
//   node leads.js --qa <file>                                 check an email draft against the copy rules
// MARKET_HOME=US,GB,...   countries outreach goes to (default US,GB,CA,AU,NZ,IE)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMap, buyersOf, suppliersOf } from './market.js';

const DIR = path.resolve(process.env.MARKET_DIR || 'market');
const FILE = path.join(DIR, 'businesses.json');
const LOG = path.join(DIR, 'suppress.json');
// Countries where cold B2B email needs prior consent: never pick senders there.
export const CONSENT_FIRST = new Set(['DE', 'IT', 'AT', 'PL']);
// Where outreach goes (the directory's home countries).
export const HOME = new Set((process.env.MARKET_HOME || 'US,GB,CA,AU,NZ,IE').split(','));
const DAY = 86_400_000;
const daysAgo = (d) => (d ? Math.floor((Date.now() - Date.parse(d)) / DAY) : null);

export function loadBusinesses() { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }

// Already contacted or asked not to be: never a sender, never named.
export function suppression() {
  const out = new Set();
  try {
    const log = JSON.parse(fs.readFileSync(LOG, 'utf8'));
    for (const e of [...(log.sent || []).map((s) => s.email), ...(log.doNotContact || [])]) {
      const x = String(e || '').toLowerCase();
      if (x) { out.add(x); out.add(x.split('@')[1]); }
    }
  } catch {}
  return out;
}

// 3 same city, 2 same region, 1 same country, 0 abroad, null same country but we don't know where (missing data, not a miss).
const near = (a, b) => {
  if (!a.country || !b.country || a.country !== b.country) return a.country && b.country ? 0 : null;
  if (a.city && b.city && a.city.toLowerCase() === b.city.toLowerCase()) return 3;
  if (a.region && b.region) return a.region.toLowerCase() === b.region.toLowerCase() ? 2 : 1;
  return null;
};

// Things done on site or face to face: distance matters. Everything else ships or works online.
const LOCAL_THINGS = new Set(['trades', 'construction', 'facility-maintenance', 'cleaning-services', 'pest-control', 'landscaping',
  'security-services', 'waste-recycling', 'commercial-property', 'property-management', 'catering', 'events-venues', 'equipment-rental',
  'delivery-courier', 'interior-design', 'real-estate-services', 'photo-video', 'live-entertainment', 'commercial-laundry',
  'client-referrals', 'patient-referrals', 'wedding-vendors', 'plants-flowers', 'architecture-engineering', 'security-equipment',
  // Marketing can be done from anywhere, but a nearby agency is the pitch a business believes.
  'marketing', 'paid-ads', 'social-media', 'seo', 'websites', 'branding-design']);
// Kinds that are chains or platforms: a cold email never reaches who decides, so they are never named.
const CHAIN_KINDS = /^(department-stores?|online-marketplaces?|supermarkets?|big-box|marketplace|e-commerce-platform|retail-chain|hypermarket|online-retailer)$/;
// Needs everyone has: they prove nothing about a particular business, so they don't count as proof.
const GENERIC = new Set(['marketing', 'paid-ads', 'websites', 'social-media', 'seo', 'branding-design']);

// Timing 1-5 from the ad dates: newest ad this week 5, this month 4, this quarter 3, older 2, unknown 1.
// +1 for a new advertiser (first ad under 60 days: setting up, buying suppliers and partners now),
// +1 for momentum (at least 3 ads and most of them running now: spending is going up).
export function timing(b) {
  const d = daysAgo(b.last || b.first);
  let t = d === null ? (b.act > 0 ? 3 : 1) : d <= 7 ? 5 : d <= 30 ? 4 : d <= 90 ? 3 : 2;
  const age = daysAgo(b.first);
  if (age !== null && age <= 60) t += 1;
  if (b.act >= 3 && b.act / Math.max(1, b.ads) >= 0.5) t += 1;
  return Math.min(5, t);
}

// Fit 1-5: how strongly they need it (3 top need or both named in the moment, 2 listed, 1 implied) plus distance.
export function fit({ need, dist, local, overlap }) {
  const d = dist === null ? 1.5 : local ? dist : dist >= 1 ? 3 : 2;
  return Math.max(1, Math.min(5, Math.round(need + d * 0.75 + (overlap ? 1 : 0) - 0.25)));
}

// Combined 1-5, the rubric in HOPES.md, with the caps.
export function rate({ need, dist, local, b, overlap }) {
  const d = dist === null ? 1 : local ? dist : dist >= 1 ? 3 : 2;
  const t = timing(b);
  let p = need + d + (t >= 4 ? 1 : 0) + (b.email ? 1 : 0) + (b.ads >= 3 && b.ads <= 200 ? 1 : 0) + (overlap ? 1 : 0);
  let r = p >= 8 ? 5 : p >= 6 ? 4 : p >= 4 ? 3 : p >= 2 ? 2 : 1;
  if (need === 1) r = Math.min(r, 2);
  if (!b.email) r = Math.min(r, 4);
  if (local && dist === 0) r = 1;
  else if (local && dist === 1) r = Math.min(r, 2);
  else if (local && dist === null) r = Math.min(r, 3); // can't tell if they are near: show, don't name
  if (t <= 2) r = Math.min(r, 3);
  if (b.ads > 200) r = Math.min(r, 3); // a chain: the person reading the email doesn't decide its buying, so it is never named
  return r;
}

// Proof from the business's own words: high when its text mentions the matched thing or moment, medium when it
// has text that doesn't, low when we only know its kind. Only high-proof businesses are named in a message.
const STOP = new Set(['and', 'the', 'for', 'with', 'other', 'sold', 'shops', 'services', 'service', 'businesses', 'general', 'their']);
const words = (s) => String(s || '').toLowerCase().match(/[a-z]{4,}/g)?.filter((w) => !STOP.has(w)) || [];
export function proof(b, why, dict) {
  const text = `${b.txt || ''} ${b.au || ''}`.toLowerCase();
  const specific = why.filter((id) => !GENERIC.has(id));
  if (!specific.length) return b.act > 0 ? 'high' : 'medium'; // only generic needs: an ad running now is the proof that they buy marketing
  if (!text.trim()) return 'low';
  const keys = new Set(specific.flatMap((id) => [...words(dict[id]?.label || dict[id] || ''), ...words(id.replace(/-/g, ' '))]));
  for (const w of keys) if (text.includes(w.slice(0, Math.max(4, w.length - 2)))) return 'high';
  return 'medium';
}

// Partners whose ads speak to the same people ("engaged couples", "homeowners") share the customer for sure.
const AUD_STOP = new Set(['people', 'adults', 'interested', 'looking', 'those', 'their', 'local', 'area', 'aged', 'women', 'with', 'from', 'want', 'who', 'and', 'the']);
const audWords = (s) => new Set(words(s).filter((w) => !AUD_STOP.has(w)));
const overlapOf = (a, b) => { if (!a.au || !b.au) return false; const x = audWords(a.au); let n = 0; for (const w of audWords(b.au)) if (x.has(w)) n++; return n >= 2; };

export function leadsFor(biz, { map, byKind, things, limit = 10, suppressed = new Set() } = {}) {
  const kind = biz.kinds.find((k) => map[k] && !map[k].skip);
  if (!kind) return { kind: null, buyers: [], suppliers: [], partners: [] };
  const me = map[kind];
  // Same trade under another name (engagement rings vs fine jewellery): they buy the same top things, so they compete.
  const rivals = (a, b) => {
    const x = new Set((a.needs || []).filter((t) => !(a.added || []).includes(t)).slice(0, 4));
    const y = (b.needs || []).filter((t) => !(b.added || []).includes(t)).slice(0, 4);
    const both = y.filter((t) => x.has(t)).length;
    return both >= 2 && both / Math.min(x.size || 1, y.length || 1) >= 0.5;
  };
  const dict = { ...things, ...(map.__moments || {}) };
  const pick = (kinds, local) => {
    const out = [];
    for (const m of kinds) for (const b of byKind.get(m.kind) || []) {
      if (b.k === biz.k || (b.d && b.d === biz.d) || CHAIN_KINDS.test(m.kind)) continue;
      if (b.email && suppressed.has(b.email.toLowerCase())) continue;
      if (b.d && suppressed.has(b.d.toLowerCase())) continue;
      const dist = near(biz, b);
      const isLocal = local ?? m.why.some((t) => LOCAL_THINGS.has(t));
      if (dist === 0 && (isLocal || m.rel !== 'supplier')) continue; // buyers and partners in another country don't make a believable pitch
      const need = m.need ?? (m.fit >= 1 ? 3 : m.fit >= 0.8 ? 2 : 1);
      const overlap = m.rel === 'partner' && overlapOf(biz, b);
      out.push({ ...b, kind: m.kind, why: m.why, dist, rel: m.rel, overlap,
        fit: fit({ need, dist, local: isLocal, overlap }), timing: timing(b),
        rating: rate({ need, dist, local: isLocal, b, overlap }), proof: proof(b, m.why, dict) });
    }
    // Ties: proven before unproven, business buyers before partners, nearer, then better timing.
    const P = { high: 2, medium: 1, low: 0 };
    out.sort((a, b) => b.rating - a.rating || P[b.proof] - P[a.proof] || (a.rel === 'partner') - (b.rel === 'partner')
      || (b.dist ?? 0.5) - (a.dist ?? 0.5) || b.timing - a.timing || b.ads - a.ads);
    // At most two per kind (a varied list) and one per business (same name under two sites or places).
    const seen = new Map(), names = new Set();
    return out.filter((x) => {
      const nm = String(x.n || '').toLowerCase();
      if (names.has(nm)) return false;
      const c = seen.get(x.kind) || 0;
      if (c >= 2) return false;
      seen.set(x.kind, c + 1); names.add(nm); return true;
    }).slice(0, limit);
  };
  const live = (l) => l.filter((m) => !map[m.kind]?.skip && !rivals(me, map[m.kind])).slice(0, 25);
  // Advertising proves a business buys marketing, so for a seller of marketing an implied need is a real one (2, not 1).
  const buyers = pick(live(buyersOf(map, kind)).map((m) => ({ ...m, rel: 'buyer', need: m.fit >= 1 ? 3 : 2 })), undefined);
  const suppliers = pick(live(suppliersOf(map, kind)).map((m) => ({ ...m, rel: 'supplier' })), undefined);
  // Partners: kinds sharing a customer moment, not the same trade and not selling the same things.
  const moments = new Set(me.moments || []);
  const localMoment = (me.moments || []).some((id) => map.__moments?.[id]?.local);
  const named = (id, k) => String(map.__moments?.[id]?.examples || '').split(/[,\s]+/).includes(k);
  const partnerKinds = Object.entries(map).filter(([k, v]) => k !== kind && !k.startsWith('__') && !v.skip && (v.moments || []).some((x) => moments.has(x))
    && !(v.sells || []).some((t) => (me.sells || []).includes(t)) && !rivals(me, v))
    .map(([k, v]) => {
      const why = (v.moments || []).filter((x) => moments.has(x));
      return { kind: k, why, rel: 'partner', n: v.n, need: why.some((id) => named(id, k) && named(id, kind)) ? 3 : 2 };
    })
    .sort((a, b) => b.why.length - a.why.length || b.n - a.n).slice(0, 25);
  const partners = pick(partnerKinds, localMoment);
  return { kind, hope: me.hope || null, partnerHope: me.partner || null, buyers, suppliers, partners };
}

export function context() {
  const { map, things } = loadMap();
  try { map.__moments = JSON.parse(fs.readFileSync(path.join(DIR, 'moments.json'), 'utf8')); } catch {}
  const all = loadBusinesses();
  const byKind = new Map();
  for (const b of all) for (const k of b.kinds) { if (!byKind.has(k)) byKind.set(k, []); byKind.get(k).push(b); }
  return { map, all, byKind, things, suppressed: suppression() };
}

// Senders for one outreach batch: a role inbox, not contacted before, not in a consent-first country,
// and at least 3 strong (4-5) matches with high proof to name. One sender per website and per kind.
export function batch(ctx, n = 25) {
  const used = new Set(), kindsUsed = new Set(), out = [];
  const pool = ctx.all.filter((b) => b.emailKind === 'role' && HOME.has(b.country) && !CONSENT_FIRST.has(b.country) && b.d && !ctx.suppressed.has(b.email.toLowerCase())
    && !ctx.suppressed.has(b.d.toLowerCase()) && timing(b) >= 3).sort((a, b) => timing(b) - timing(a) || b.act - a.act);
  for (const b of pool) {
    if (out.length >= n) break;
    if (used.has(b.d)) continue;
    const r = leadsFor(b, { ...ctx, limit: 8 });
    if (!r.kind || kindsUsed.has(r.kind) || !r.hope) continue;
    const strong = [...r.buyers, ...r.partners].filter((x) => x.rating >= 4 && x.proof === 'high');
    if (strong.length < 3) continue;
    used.add(b.d); kindsUsed.add(r.kind);
    out.push({ name: b.n, email: b.email, domain: b.d, kind: r.kind, where: [b.city, b.region, b.country].filter(Boolean).join(', '),
      hope: r.hope, name3: strong.slice(0, 3).map((x) => ({ name: x.n, domain: x.d, kind: x.kind, rel: x.rel, why: x.why, rating: x.rating, fit: x.fit, timing: x.timing, where: [x.city, x.country].filter(Boolean).join(', ') })),
      at: new Date().toISOString() });
  }
  return { senders: out, grade: grade(out) };
}

// A-F before sending: role inboxes, one per website, enough proven names, no consent-first countries.
export function grade(list) {
  if (!list.length) return { grade: 'F', why: 'empty list' };
  const share = (f) => list.filter(f).length / list.length;
  const dupes = list.length - new Set(list.map((x) => x.domain)).size;
  const named = share((x) => x.name3.length >= 3);
  const five = share((x) => x.name3.every((y) => y.rating === 5));
  const consent = share((x) => CONSENT_FIRST.has(x.where.split(', ').pop()));
  const s = named * 50 + five * 30 + (dupes ? 0 : 10) + (consent ? 0 : 10);
  return { grade: s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F', named, fiveStar: five, duplicates: dupes, consentFirst: consent,
    send: s >= 70 };
}

// Copy rules (HOPES.md "Email copy"): 50-90 words, a short reply possible, no hype, no em dashes, no numbers about us.
const HYPE = /\b(unlock|skyrocket|boost|supercharge|game-?changing|explode|effortless|guaranteed|secret|10x|revolutioni[sz]e|leverage|synergy|delve|seamless)\b/i;
export function qa(text) {
  const body = String(text).replace(/^subject:.*$/im, '').trim();
  const n = (body.match(/\S+/g) || []).length;
  const issues = [];
  if (n < 50 || n > 90) issues.push(`${n} words (aim for 50-90)`);
  if (/—/.test(text)) issues.push('em dash');
  if (HYPE.test(text)) issues.push(`hype word: ${text.match(HYPE)[0]}`);
  if (/\b\d[\d,]{2,}\s+(businesses|advertisers|ads|companies)\b/i.test(text)) issues.push('a number about our own directory');
  if (!/\?/.test(body)) issues.push('no question to reply to');
  if (!/no thanks|unsubscribe|not interested|won't write again|opt out/i.test(text)) issues.push('no opt-out line');
  if (/^(re|fwd?):/im.test(text)) issues.push('fake reply or forward subject');
  return { words: n, ok: issues.length === 0, issues };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [arg, n] = process.argv.slice(2);
  if (arg === '--qa') console.log(qa(fs.readFileSync(n, 'utf8')));
  else if (arg === '--batch') {
    const { senders, grade: g } = batch(context(), Number(n) || 25);
    const file = path.join(DIR, 'outreach', `batch-${new Date().toISOString().slice(0, 10)}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ grade: g, senders }, null, 1));
    console.log(`${senders.length} senders, grade ${g.grade}${g.send ? '' : ' (do not send)'} → ${file}`);
    for (const s of senders) console.log(`  ${s.name} · ${s.kind} · ${s.where}\n    ${s.name3.map((x) => `${x.rating}★ ${x.name} (${x.kind})`).join('; ')}`);
  } else {
    const ctx = context();
    const biz = ctx.all.find((b) => b.d === arg || b.k === arg || b.n?.toLowerCase() === String(arg).toLowerCase());
    if (!biz) { console.log(`${arg}: no such business`); process.exit(1); }
    const r = leadsFor(biz, { ...ctx, limit: Number(n) || 6 });
    console.log(`${biz.n} (${biz.d}) · ${r.kind} · ${[biz.city, biz.region, biz.country].filter(Boolean).join(', ')} · timing ${timing(biz)}/5`);
    if (r.hope) console.log(`Hope: ${r.hope}`);
    const show = (t, l) => { console.log(`\n${t}`); for (const x of l) console.log(`  ${x.rating}★ fit ${x.fit} timing ${x.timing} proof ${x.proof} · ${x.n} · ${x.kind} · ${[x.city, x.country].filter(Boolean).join(', ')} · ${x.why.join(', ')}${x.overlap ? ' · same audience' : ''}${x.email ? ' · email' : ''}`); };
    show('Buyers', r.buyers); show('Partners', r.partners); show('Suppliers', r.suppliers);
  }
}
