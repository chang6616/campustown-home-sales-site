// Data loading, the data rules, statistics and number formatting.
// Every number on the site is computed in the browser from data/site_sales.json.

// ---- Data rules -----------------------------------------------------------
// The site uses every rule. Set one to false to see the raw numbers again
// (checks/before_cleaning.md was made with all four set to false).
export const RULES = {
  priceScope: true,      // keep only sales from $10,000 to $5,000,000 (inclusive)
  domNonNegative: true,  // drop negative days on market as errors
  taxRule: true,         // Q6: 0 < tax < 10% of sale price
  sqftPositive: true,    // $ per sq ft: skip living_area_sqft = 0
};
export const PRICE_LO = 10_000;
export const PRICE_HI = 5_000_000;

export const inScope = (r) => !RULES.priceScope || (r.price >= PRICE_LO && r.price <= PRICE_HI);
export const hasDom = (r) => r.dom !== null && (!RULES.domNonNegative || r.dom >= 0);
export const ppsf = (r) => {
  if (r.sqft === null) return null;
  if (RULES.sqftPositive && r.sqft <= 0) return null;
  return r.price / r.sqft;
};

// Short names for the 11 campus areas, used on chart axes where space is tight.
export const AREA_SHORT = {
  "Purdue University": "Purdue",
  "The Pennsylvania State University": "Penn State",
  "The University of Iowa": "Iowa",
  "The University of North Carolina at Chapel Hill": "UNC Chapel Hill",
  "University of California, Davis": "UC Davis",
  "University of Florida": "Florida",
  "University of Georgia": "Georgia",
  "University of Illinois Urbana-Champaign": "Illinois",
  "University of Michigan": "Michigan",
  "University of Virginia": "Virginia",
  "University of Wisconsin-Madison": "Wisconsin",
};
export const short = (area) => AREA_SHORT[area] || area;

// ---- Loading ----------------------------------------------------------------
const DAY = 86_400_000;
const toDay = (s) => (s ? Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null);

export async function loadData(url = "data/site_sales.json?v=20261211a") {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);
  const d = await res.json();
  const c = d.columns;
  const rows = new Array(d.rows);
  for (let i = 0; i < d.rows; i++) {
    const l = toDay(c.list[i]);
    const k = toDay(c.contract[i]);
    const s = c.sale[i];
    rows[i] = {
      id: c.id[i],
      city: d.cities[c.city[i]],
      area: d.areas[c.area[i]],
      lat: c.lat[i],
      lon: c.lon[i],
      miles: c.miles[i],
      price: c.price[i],
      beds: c.beds[i],
      sqft: c.sqft[i],
      tax: c.tax[i],
      garage: c.garage[i],
      basement: c.basement[i],
      fireplace: c.fireplace[i],
      year: s ? +s.slice(0, 4) : null,
      month: s ? +s.slice(5, 7) : null,
      // Days on market = contract_date - list_date. Null unless both dates exist.
      dom: l !== null && k !== null ? Math.round((k - l) / DAY) : null,
    };
  }
  return { rows, cities: d.cities, areas: d.areas };
}

// ---- Statistics ---------------------------------------------------------------
export function median(values) {
  const v = values.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
export function mean(values) {
  const v = values.filter((x) => x !== null && x !== undefined);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
export const sum = (values) => values.reduce((a, b) => a + (b ?? 0), 0);

export function groupBy(rows, key) {
  const m = new Map();
  for (const r of rows) {
    const k = typeof key === "function" ? key(r) : r[key];
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

// All keys whose value equals the best value (ties are reported together).
export function winners(items, valueOf, best = "max") {
  const vals = items.map(valueOf).filter((v) => v !== null);
  if (!vals.length) return [];
  const target = best === "max" ? Math.max(...vals) : Math.min(...vals);
  return items.filter((it) => valueOf(it) === target);
}

// ---- Formatting -----------------------------------------------------------------
const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const fmt = {
  usd: (v) => (v === null || !Number.isFinite(v) ? "n/a" : "$" + nf0.format(Math.round(v))),
  usdK: (v) => (v >= 1e6 ? "$" + +(v / 1e6).toFixed(1) + "M" : v >= 1e3 ? "$" + Math.round(v / 1e3) + "K" : "$" + v),
  int: (v) => (v === null ? "n/a" : nf0.format(v)),
  one: (v) => (v === null || !Number.isFinite(v) ? "n/a" : nf1.format(v)),
  pct: (v, d = 1) => (v === null || !Number.isFinite(v) ? "n/a" : v.toFixed(d) + "%"),
  signedPct: (v, d = 1) => (v === null ? "n/a" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "%"),
  days: (v) => (v === null ? "n/a" : (Number.isInteger(v) ? nf0.format(v) : nf1.format(v)) + (v === 1 ? " day" : " days")),
  miles: (v) => (v === null ? "n/a" : v.toFixed(2) + " mi"),
  sales: (n) => nf0.format(n) + (n === 1 ? " sale" : " sales"),
};

// "A", "A and B", "A, B and C"
export function listJoin(items) {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
