// Leads for one business from the market map: buyers (they need what it sells), suppliers (they sell
// what it needs) and partners (they serve the same customer moment, nearby when the moment is local).
// Each match is rated 1-5 (see references/HOPES.md). Input: <MARKET_DIR>/businesses.json, one row per business:
//   { k, n, d, kinds: [kind slugs], country, city, region, ads, act, email, emailKind: 'role'|'personal'|null }
//   MARKET_DIR=./market node leads.js <domain|key|name> [n]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMap, buyersOf, suppliersOf } from './market.js';

const DIR = path.resolve(process.env.MARKET_DIR || 'market');
const FILE = path.join(DIR, 'businesses.json');
export function loadBusinesses() { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }

// Where two businesses are relative to each other: 3 same city, 2 same region, 1 same country, 0 apart or unknown.
const near = (a, b) => {
  if (!a.country || a.country !== b.country) return 0;
  if (a.city && b.city && a.city.toLowerCase() === b.city.toLowerCase()) return 3;
  if (a.region && b.region && a.region.toLowerCase() === b.region.toLowerCase()) return 2;
  return 1;
};

// Things done on site or face to face: distance matters. Everything else ships or works online.
const LOCAL_THINGS = new Set(['trades', 'construction', 'facility-maintenance', 'cleaning-services', 'pest-control', 'landscaping',
  'security-services', 'waste-recycling', 'commercial-property', 'property-management', 'catering', 'events-venues', 'equipment-rental',
  'delivery-courier', 'interior-design', 'real-estate-services', 'photo-video', 'live-entertainment', 'commercial-laundry',
  'client-referrals', 'patient-referrals', 'wedding-vendors', 'plants-flowers', 'architecture-engineering', 'security-equipment']);

// 1-5 potential, the rubric in data/market/HOPES.md.
// need: 3 top-3 need or both named in the moment, 2 listed or looser moment, 1 implied. dist: 3 city, 2 region, 1 country, 0 abroad.
export function rate({ need, dist, local, b }) {
  const d = local ? dist : dist >= 1 ? 3 : 2;
  let p = need + d + (b.act > 0 ? 1 : 0) + (b.email ? 1 : 0) + (b.ads >= 3 && b.ads <= 200 ? 1 : 0);
  let r = p >= 8 ? 5 : p >= 6 ? 4 : p >= 4 ? 3 : p >= 2 ? 2 : 1;
  if (need === 1) r = Math.min(r, 2);
  if (!b.email) r = Math.min(r, 4);
  if (local && dist === 0) r = 1;
  else if (local && dist === 1) r = Math.min(r, 2);
  if (!(b.act > 0)) r = Math.min(r, 3);
  if (b.ads > 200) r = Math.min(r, 4);
  return r;
}

export function leadsFor(biz, { map, all, byKind, limit = 10 } = {}) {
  const kind = biz.kinds.find((k) => map[k]);
  if (!kind) return { kind: null, buyers: [], suppliers: [], partners: [] };
  const pick = (kinds, local) => {
    const out = [];
    for (const m of kinds) for (const b of byKind.get(m.kind) || []) {
      if (b.k === biz.k) continue;
      const dist = near(biz, b);
      const isLocal = local ?? m.why.some((t) => LOCAL_THINGS.has(t));
      if (isLocal && dist === 0) continue;
      const need = m.need ?? (m.fit >= 1 ? 3 : m.fit >= 0.8 ? 2 : 1);
      out.push({ ...b, kind: m.kind, why: m.why, dist, rel: m.rel, rating: rate({ need, dist, local: isLocal, b }) });
    }
    // Ties: business buyers before partners, then nearer, then advertising now. One business per kind keeps the list varied.
    out.sort((a, b) => b.rating - a.rating || (a.rel === 'partner') - (b.rel === 'partner') || b.dist - a.dist || b.act - a.act || b.ads - a.ads);
    const seen = new Map(), names = new Set();
    return out.filter((x) => {
      const nm = String(x.n || '').toLowerCase();
      if (names.has(nm)) return false; // the same business listed under two websites or places
      const c = seen.get(x.kind) || 0;
      if (c >= 2) return false;
      seen.set(x.kind, c + 1); names.add(nm); return true;
    }).slice(0, limit);
  };
  const me = map[kind];
  const live = (l) => l.filter((m) => !map[m.kind]?.skip).slice(0, 25);
  // Advertising proves a business buys marketing, so for a seller of marketing an implied need is a real one (2, not 1).
  const buyers = pick(live(buyersOf(map, kind)).map((m) => ({ ...m, rel: 'buyer', need: m.fit >= 1 ? 3 : 2 })), undefined);
  const suppliers = pick(live(suppliersOf(map, kind)).map((m) => ({ ...m, rel: 'supplier' })), undefined);
  // Partners: kinds sharing a customer moment, not the same kind and not each other's direct competitor.
  const moments = new Set(me.moments || []);
  // Same trade under another name (engagement rings vs fine jewellery): they buy the same top things, so they compete.
  const rivals = (a, b) => {
    const x = new Set((a.needs || []).filter((t) => !(a.added || []).includes(t)).slice(0, 4));
    const y = (b.needs || []).filter((t) => !(b.added || []).includes(t)).slice(0, 4);
    const both = y.filter((t) => x.has(t)).length;
    return both >= 2 && both / Math.min(x.size || 1, y.length || 1) >= 0.5;
  };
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
  const { map } = loadMap();
  try { map.__moments = JSON.parse(fs.readFileSync(path.join(DIR, 'moments.json'), 'utf8')); } catch {}
  const all = loadBusinesses();
  const byKind = new Map();
  for (const b of all) for (const k of b.kinds) { if (!byKind.has(k)) byKind.set(k, []); byKind.get(k).push(b); }
  return { map, all, byKind };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [arg, n] = process.argv.slice(2);
  {
    const ctx = context();
    const biz = ctx.all.find((b) => b.d === arg || b.k === arg || b.n?.toLowerCase() === String(arg).toLowerCase());
    if (!biz) { console.log(`${arg}: no such business`); process.exit(1); }
    const r = leadsFor(biz, { ...ctx, limit: Number(n) || 6 });
    console.log(`${biz.n} (${biz.d}) · ${r.kind} · ${[biz.city, biz.region, biz.country].filter(Boolean).join(', ')}`);
    if (r.hope) console.log(`Hope: ${r.hope}`);
    const show = (t, l) => { console.log(`\n${t}`); for (const x of l) console.log(`  ${x.rating}★ ${x.n} · ${x.kind} · ${[x.city, x.country].filter(Boolean).join(', ')} · ${x.why.join(', ')}${x.act ? ' · ads running' : ''}${x.email ? ' · email' : ''}`); };
    show('Buyers', r.buyers); show('Partners', r.partners); show('Suppliers', r.suppliers);
  }
}
