// Who sells to whom. <MARKET_DIR>/things.json is the shared list of goods and services;
// <MARKET_DIR>/parts/part-*.json say, for each kind of business, what it sells to businesses, what it needs,
// and which customer moments it serves. A match: kind A sells a thing kind B needs, so B's businesses are A's leads.
//   MARKET_DIR=./market node market.js          join and check the parts, write map.json, print sample chains
//   MARKET_DIR=./market node market.js <kind>   buyers and suppliers of one kind
// MARKET_IMPLIED=marketing,paid-ads,websites   needs every kind has (e.g. when every business in your list advertises)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(process.env.MARKET_DIR || 'market');
const IMPLIED = String(process.env.MARKET_IMPLIED || '').split(',').map((s) => s.trim()).filter(Boolean);
const read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));

export function loadMap() {
  for (const need of ['things.json', 'parts']) if (!fs.existsSync(path.join(DIR, need))) {
    throw new Error(`${path.join(DIR, need)} not found. Set MARKET_DIR to a folder with things.json, moments.json and parts/ (see SKILL.md "Setup").`);
  }
  const things = read('things.json');
  const map = {};
  const bad = [];
  const PARTS = path.join(DIR, 'parts');
  for (const f of fs.readdirSync(PARTS).filter((f) => /^part-\d+\.json$/.test(f)).sort()) Object.assign(map, read(path.join('parts', f)));
  let moments = {};
  try { moments = read('moments.json'); } catch {}
  for (const [k, v] of Object.entries(map)) for (const t of v.moments || []) if (!moments[t]) bad.push(`${k}: moment ${t}`);
  for (const [k, v] of Object.entries(map)) for (const t of [...(v.sells || []), ...(v.needs || [])]) if (!things[t]) bad.push(`${k}: ${t}`);
  // How many businesses each kind has (optional kinds.json: [{kind, n}]), so big markets rank above tiny vague ones.
  let counts = {};
  try { counts = Object.fromEntries(read('kinds.json').map((k) => [k.kind, k.n])); } catch {}
  // Needs every kind has (MARKET_IMPLIED), added where a part leaves them out; they count as weak needs.
  for (const [k, v] of Object.entries(map)) {
    v.n = counts[k] || 0;
    v.needs = [...(v.needs || [])];
    v.added = IMPLIED.filter((t) => !v.needs.includes(t));
    v.needs.push(...v.added);
  }
  return { things, map, bad };
}

// Buyers of a kind: other kinds that need something it sells, scored by how early that need is in their list.
export function buyersOf(map, kind) {
  const sells = new Set(map[kind]?.sells || []);
  const out = [];
  for (const [k, v] of Object.entries(map)) {
    if (k === kind) continue;
    const hits = (v.needs || []).map((t, i) => [t, i]).filter(([t]) => sells.has(t));
    if (hits.length) out.push({ kind: k, n: v.n, why: hits.map(([t]) => t), fit: fitOf(hits, v.added), score: weigh(hits, v.n, v.added) });
  }
  return out.sort((a, b) => b.score - a.score);
}

// Market size times how strongly they need it: a top-3 need counts fully, a listed one 0.8,
// one they only have because they advertise (added in loadMap) 0.6.
const fitOf = (hits, added) => Math.max(...hits.map(([t, i]) => (added.includes(t) ? 0.6 : i < 3 ? 1 : 0.8)));
const weigh = (hits, n, added) => Math.round((n || 1) * fitOf(hits, added));

// Suppliers of a kind: kinds that sell something it needs.
export function suppliersOf(map, kind) {
  const needs = map[kind]?.needs || [];
  const out = [];
  for (const [k, v] of Object.entries(map)) {
    if (k === kind) continue;
    const hits = needs.map((t, i) => [t, i]).filter(([t]) => (v.sells || []).includes(t));
    if (hits.length) out.push({ kind: k, n: v.n, why: hits.map(([t]) => t), fit: fitOf(hits, map[kind].added), score: weigh(hits, v.n, map[kind].added) });
  }
  return out.sort((a, b) => b.score - a.score);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { map, bad } = loadMap();
  const kinds = process.argv.slice(2);
  if (!kinds.length) {
    fs.writeFileSync(path.join(DIR, 'map.json'), JSON.stringify(map, (key, val) => (key === 'n' || key === 'added' ? undefined : val)));
    console.log(`${Object.keys(map).length} kinds in ${path.join(DIR, 'map.json')}; ${bad.length} unknown things${bad.length ? ': ' + bad.slice(0, 10).join(', ') : ''}`);
    const noSells = Object.entries(map).filter(([, v]) => !(v.sells || []).length).length;
    console.log(`${noSells} kinds sell only to consumers (they are buyers, not sellers, in this map)`);
  }
  for (const k of kinds.length ? kinds : Object.keys(map).slice(0, 3)) {
    if (!map[k]) { console.log(`\n${k}: not in the map`); continue; }
    const top = (l) => l.slice(0, 8).map((x) => `${x.kind} ${x.n} (${x.why.join(', ')})`).join('; ') || 'none';
    console.log(`\n${k}  sells ${map[k].sells.join(', ') || '-'} to ${map[k].to}`);
    console.log(`  buyers:    ${top(buyersOf(map, k))}`);
    console.log(`  suppliers: ${top(suppliersOf(map, k))}`);
  }
}
