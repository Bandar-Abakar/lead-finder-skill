// Leads for one business from the market map: buyers (they need what it sells), suppliers (they sell
// what it needs) and partners (they serve the same customer moment, nearby when the moment is local).
// Every match gets fit (is it the right business) and timing (is now the moment), each 1-5, a combined
// rating 1-5, and a proof level from the business's own text. See references/HOPES.md.
// Input: <MARKET_DIR>/businesses.json, one row per business:
//   { k, n, d, kinds: [kind slugs], country, city, region, ads, act, first, last, email, emailKind: 'role'|'personal'|null, au, txt }
//   (first/last: ISO dates of the oldest and newest ad or listing; au: who its ads speak to; txt: its own description and products)
// Optional in <MARKET_DIR>: suppress.json { sent: [{ email }], doNotContact: [email or domain] }; kinds.json [{ kind, label, n }];
//   audited.json [business keys a reviewer has read: only these can be senders]; fixes/senders-*.json and fixes/pairs-*.json (reviews).
//   MARKET_DIR=./market node leads.js <domain|key|name> [n]   best matches for one business
//   MARKET_DIR=./market node leads.js --batch [n]             pick n outreach senders with strong, proven, judged matches; grade the list
//   MARKET_DIR=./market node leads.js --pairs [n]             pairings a batch would use that no reviewer has judged yet
//   node leads.js --qa <file>                                 check an email draft against the copy rules
// MARKET_HOME=US,GB,...   countries outreach goes to (default US,GB,CA,AU,NZ,IE)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMap, buyersOf, suppliersOf } from './market.js';

const DIR = path.resolve(process.env.MARKET_DIR || 'market');
const ROOT = DIR;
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
// Loose links: true for many unrelated businesses, so on their own they never justify naming one (need 1, capped at 2).
const WEAK = new Set(['staff-training', 'client-referrals', 'affiliates-partners', 'content-licensing', 'content-pr', 'influencers',
  'media-sponsorship', 'business-insurance', 'lab-testing', 'patient-referrals', 'software', 'ai-automation', 'hosting-cloud', 'consulting',
  'winning-more-customers', 'launching-a-product', 'starting-a-business', 'growing-a-team', 'self-care-day', 'gift-giving', 'surgery-or-serious-illness',
  'injury-recovery', 'money-trouble', 'tax-season', 'growing-savings', 'creative-hobby', 'outdoor-and-leisure', 'career-change']);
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
// Not local: same region 3, same country 2, abroad 1 (a nearby supplier or buyer is still the easier first deal).
const farOK = (dist) => (dist === null ? 2 : dist >= 2 ? 3 : dist === 1 ? 2 : 1);
export function fit({ need, dist, local, overlap }) {
  const d = dist === null ? 1.5 : local ? dist : farOK(dist);
  return Math.max(1, Math.min(5, Math.round(need + d * 0.75 + (overlap ? 1 : 0) - 0.25)));
}

// Combined 1-5, the rubric in HOPES.md, with the caps.
export function rate({ need, dist, local, b, overlap }) {
  const d = dist === null ? 1 : local ? dist : farOK(dist);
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

// The page that ran the ad is not always the business ("Womanly Magazine" advertising perifit.co). A name is only
// trusted when it shares a word with the website; otherwise the website is shown, so a message never names the wrong company.
export function displayName(b) {
  if (!b.d) return b.n;
  const site = b.d.replace(/^www\./, '').split('.')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
  const ws = String(b.n || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  const joined = ws.join('');
  const ok = ws.some((w) => site.includes(w) || w.includes(site)) || (joined && (site.includes(joined.slice(0, 6)) || joined.includes(site.slice(0, 6))));
  if (ok) return b.n;
  const parts = b.d.toLowerCase().split('.');
  const two = /^(co|com|org|net|gov|edu|ac)$/.test(parts[parts.length - 2] || '') ? 3 : 2; // shop.example.co.uk -> example.co.uk
  return parts.slice(-two).join('.');
}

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
    for (const m of kinds) {
      if (map.__bad?.has(`${kind}>${m.kind}>${m.rel}`)) continue;
      for (const b of byKind.get(m.kind) || []) {
      if (b.k === biz.k || (b.d && b.d === biz.d) || CHAIN_KINDS.test(m.kind) || b.noSend) continue;
      if (b.email && suppressed.has(b.email.toLowerCase())) continue;
      if (b.d && suppressed.has(b.d.toLowerCase())) continue;
      const dist = near(biz, b);
      const isLocal = local ?? m.why.some((t) => LOCAL_THINGS.has(t));
      if (dist === 0 && (isLocal || m.rel !== 'supplier')) continue; // buyers and partners in another country don't make a believable pitch
      let need = m.need ?? (m.fit >= 1 ? 3 : m.fit >= 0.8 ? 2 : 1);
      if (m.why.every((t) => WEAK.has(t) || GENERIC.has(t)) && m.why.some((t) => WEAK.has(t))) need = 1;
      const overlap = m.rel === 'partner' && overlapOf(biz, b);
      out.push({ ...b, kind: m.kind, why: m.why, dist, rel: m.rel, overlap,
        fit: fit({ need, dist, local: isLocal, overlap }), timing: timing(b),
        rating: rate({ need, dist, local: isLocal, b, overlap }), proof: proof(b, m.why, dict),
        judged: map.__good?.has(`${kind}>${m.kind}>${m.rel}`) || false });
      }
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
  // Corrections from reading the businesses (data/market/fixes/*.json): the right kind, and who is not a sensible recipient.
  const fixes = {};
  try { for (const f of fs.readdirSync(path.join(DIR, 'fixes')).filter((f) => f.endsWith('.json'))) Object.assign(fixes, JSON.parse(fs.readFileSync(path.join(DIR, 'fixes', f), 'utf8'))); } catch {}
  for (const b of all) {
    const f = fixes[b.k];
    if (!f) continue;
    if (f.kind && f.kind !== b.kinds[0]) b.kinds = [f.kind, ...b.kinds.filter((k) => k !== f.kind)];
    if (f.send === false) b.noSend = true;
    if (f.conf === 'low') b.lowConf = true;
  }
  // No kind at all: guess one from the business's own name and text against the kind labels, only when every
  // word of a label appears ("roofing contractor"). Marked guessed: never a sender, and named only with high proof.
  const labels = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'kinds.json'), 'utf8')); } catch { return []; } })()
    .filter((k) => map[k.kind] && !map[k.kind].skip)
    .map((k) => ({ kind: k.kind, ws: (k.label.toLowerCase().replace(/&amp;|&/g, ' ').match(/[a-z]{4,}/g) || [])
      .filter((w) => !['businesses', 'business', 'services', 'service', 'company', 'companies', 'shops', 'stores', 'website', 'websites'].includes(w))
      .map((w) => w.replace(/(ies|es|s)$/, '')) }))
    .filter((l) => l.ws.length).sort((a, b) => b.ws.length - a.ws.length || b.ws.join('').length - a.ws.join('').length);
  let guessed = 0;
  for (const b of all) {
    if (b.kinds.some((k) => map[k])) continue;
    const text = `${b.n || ''} ${b.txt || ''}`.toLowerCase();
    if (!b.txt) continue;
    const name = String(b.n || '').toLowerCase();
    const re = (w) => new RegExp(`\\b${w}(s|es|ies|y)?\\b`, 'g');
    // One-word labels ("book", "property") also appear as ordinary words: the word must be in the name or said twice.
    const hit = labels.find((l) => l.ws.every((w) => re(w).test(text))
      && (l.ws.length > 1 || re(l.ws[0]).test(name) || (text.match(re(l.ws[0])) || []).length >= 2));
    if (hit) { b.kinds = [hit.kind, ...b.kinds]; b.guessed = true; guessed++; }
  }
  map.__guessed = guessed;
  // Pairings judged by a reviewer (data/market/fixes/pairs-*.json): "from>to>rel" bad ones are dropped,
  // and only good ones may be named in an email.
  const badPairs = new Map(), goodPairs = new Set();
  try {
    for (const f of fs.readdirSync(path.join(DIR, 'fixes')).filter((f) => /^pairs-.*\.json$/.test(f))) {
      const j = JSON.parse(fs.readFileSync(path.join(DIR, 'fixes', f), 'utf8'));
      for (const [k, v] of Object.entries(j.bad || {})) badPairs.set(k, v);
      for (const k of j.good || []) goodPairs.add(k);
    }
  } catch {}
  map.__bad = badPairs; map.__good = goodPairs;
  // Only businesses a reviewer has read may receive an email (data/market/audited.json; see the skill's "Audit senders").
  let audited = new Set();
  try { audited = new Set(JSON.parse(fs.readFileSync(path.join(DIR, 'audited.json'), 'utf8'))); } catch {}
  for (const b of all) if (!audited.has(b.k)) b.unaudited = true;
  const byKind = new Map();
  for (const b of all) for (const k of b.kinds) { if (!byKind.has(k)) byKind.set(k, []); byKind.get(k).push(b); }
  return { map, all, byKind, things, suppressed: suppression() };
}

// Senders for one outreach batch: a role inbox, not contacted before, not in a consent-first country,
// and at least 3 strong (4-5) matches with high proof to name. One sender per website and per kind.
export function batch(ctx, n = 25) {
  const used = new Set(), kindsUsed = new Set(), out = [], namedCount = new Map();
  const pool = ctx.all.filter((b) => b.emailKind === 'role' && !b.unaudited && !b.noSend && !b.lowConf && HOME.has(b.country) && !CONSENT_FIRST.has(b.country) && b.d && !ctx.suppressed.has(b.email.toLowerCase())
    && !ctx.suppressed.has(b.d.toLowerCase()) && timing(b) >= 3).sort((a, b) => timing(b) - timing(a) || b.act - a.act);
  for (const b of pool) {
    if (out.length >= n) break;
    if (used.has(b.d)) continue;
    const r = leadsFor(b, { ...ctx, limit: 12 });
    if (!r.kind || kindsUsed.has(r.kind) || !r.hope) continue;
    // A sender is a local business we can place, or a real business-to-business seller with specific things to sell.
    // Online consumer brands (candles, t-shirts) have only loose, nationwide matches: they wait until there's a better angle.
    const me = ctx.map[r.kind];
    const b2b = me.to !== 'consumers' && (me.sells || []).some((t) => !WEAK.has(t) && !GENERIC.has(t));
    if (!b2b && !b.city) continue;
    // Named businesses: proven, rated 4-5, and near the sender when we know where the sender is.
    const strong = [...r.buyers, ...r.partners].filter((x) => x.rating >= 4 && x.proof === 'high' && (x.judged || ctx.unjudged) && !x.guessed && (!b.city || (x.dist ?? 0) >= 2));
    // The same business named in more than two emails of one batch looks like a template: spread the names.
    const fresh = strong.filter((x) => (namedCount.get(x.k) || 0) < 2);
    if (fresh.length < 3) continue;
    strong.splice(0, strong.length, ...fresh);
    for (const x of strong.slice(0, 3)) namedCount.set(x.k, (namedCount.get(x.k) || 0) + 1);
    used.add(b.d); kindsUsed.add(r.kind);
    out.push({ name: displayName(b), email: b.email, domain: b.d, kind: r.kind, where: [b.city, b.region, b.country].filter(Boolean).join(', '),
      hope: r.hope, name3: strong.slice(0, 3).map((x) => ({ name: displayName(x), domain: x.d, kind: x.kind, rel: x.rel, why: x.why, rating: x.rating, fit: x.fit, timing: x.timing, where: [x.city, x.country].filter(Boolean).join(', ') })),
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
  if (arg === '--pairs') {
    // Pairings a large batch would use that no reviewer has judged yet: the input for the next review round.
    const ctx = context(); const { senders } = batch({ ...ctx, map: ctx.map, unjudged: true }, Number(n) || 400);
    const out = new Map();
    for (const s of senders) {
      const r = leadsFor(ctx.all.find((b) => b.d === s.domain), { ...ctx, limit: 12 });
      for (const x of [...r.buyers, ...r.partners, ...r.suppliers]) {
        const key = `${r.kind}>${x.kind}>${x.rel}`;
        if (x.rating >= 4 && !x.judged && !out.has(key)) out.set(key, { from: r.kind, to: x.kind, rel: x.rel, why: x.why, example: `${s.name} -> ${x.n}` });
      }
    }
    const file = path.join(DIR, 'unjudged-pairs.json');
    fs.writeFileSync(file, JSON.stringify([...out.values()]));
    console.log(`${out.size} unjudged pairings → ${path.relative(ROOT, file)}`);
  }
  else if (arg === '--qa') console.log(qa(fs.readFileSync(n, 'utf8')));
  else if (arg === '--batch') {
    const { senders, grade: g } = batch(context(), Number(n) || 25);
    const file = path.join(DIR, 'outreach', `batch-${new Date().toISOString().slice(0, 10)}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ grade: g, senders }, null, 1));
    console.log(`${senders.length} senders, grade ${g.grade}${g.send ? '' : ' (do not send)'} → ${path.relative(ROOT, file)}`);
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
