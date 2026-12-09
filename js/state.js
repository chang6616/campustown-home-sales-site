// Filter state, kept in the page address so a copied link shows the same view.
import { inScope, PRICE_LO, PRICE_HI, RULES } from "./util.js?v=20261208a";

// Defaults. Only values that differ from these are written to the address.
export const DEFAULTS = {
  loc: "",        // "" | "a:<campus area>" | "c:<city>"
  year: "",       // "" | 2023..2026
  beds: "",       // "" | "1".."4" | "5+"
  pmin: "",       // price range, whole dollars, blank = no limit
  pmax: "",
  dmin: "0",      // distance to campus, miles
  dmax: "15.2",
  fireplace: "any", // any | yes | no | unknown
  basement: "any",
  garage: "any",
  cmpA: "a:University of Illinois Urbana-Champaign", // comparison, same format as loc
  cmpB: "a:Purdue University",
  // Q7 to Q10 controls
  q7beds: "3",
  q8min: "200000",
  q8max: "400000",
  q9city: "Champaign, IL",
  q9year: "2025",
  q10area: "University of Illinois Urbana-Champaign",
  q10budget: "400000",
  q10beds: "3",
};

export const state = { ...DEFAULTS };
const listeners = new Set();

export function readURL() {
  const q = new URLSearchParams(location.search);
  for (const k of Object.keys(DEFAULTS)) if (q.has(k)) state[k] = q.get(k);
}

function writeURL() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state)) if (v !== DEFAULTS[k]) q.set(k, v);
  const s = q.toString();
  history.replaceState(null, "", s ? "?" + s : location.pathname);
}

// Change one or more settings; listeners re-render.
export function set(patch) {
  Object.assign(state, patch);
  writeURL();
  for (const fn of listeners) fn(patch);
}
export const onChange = (fn) => listeners.add(fn);

export function reset() {
  const keep = {};
  for (const k of Object.keys(DEFAULTS)) if (/^(q\d|cmp)/.test(k)) keep[k] = state[k];
  set({ ...DEFAULTS, ...keep });
}

// ---- Applying the filters ----------------------------------------------------
const num = (s) => (s === "" || s === null || s === undefined || Number.isNaN(+s) ? null : +s);

function featureOk(v, choice) {
  if (choice === "any") return true;
  if (choice === "unknown") return v === null; // blank = not reported, never "no"
  return v === (choice === "yes" ? 1 : 0);
}

export function locMatch(loc) {
  if (!loc) return () => true;
  const kind = loc.slice(0, 2);
  const name = loc.slice(2);
  return kind === "a:" ? (r) => r.area === name : (r) => r.city === name;
}

// Rows matching the filter bar. opts.ignoreLoc skips the location filter
// (used by the comparison, which picks its own two places).
export function filterRows(rows, opts = {}) {
  const f = state;
  const loc = opts.ignoreLoc ? () => true : locMatch(f.loc);
  const year = num(f.year);
  const pmin = num(f.pmin);
  const pmax = num(f.pmax);
  const dmin = num(f.dmin);
  const dmax = num(f.dmax);
  return rows.filter((r) => {
    if (!inScope(r)) return false;
    if (!loc(r)) return false;
    if (year !== null && r.year !== year) return false;
    if (f.beds) {
      if (f.beds === "5+" ? r.beds < 5 : r.beds !== +f.beds) return false;
    }
    if (pmin !== null && r.price < pmin) return false; // limits include their end values
    if (pmax !== null && r.price > pmax) return false;
    if (dmin !== null && r.miles < dmin) return false;
    if (dmax !== null && r.miles > dmax) return false;
    if (!featureOk(r.fireplace, f.fireplace)) return false;
    if (!featureOk(r.basement, f.basement)) return false;
    if (!featureOk(r.garage, f.garage)) return false;
    return true;
  });
}

export const locLabel = (loc) => (loc ? loc.slice(2) : "All areas");

export function describePriceScope() {
  return RULES.priceScope
    ? `Sales from $${PRICE_LO.toLocaleString()} to $${PRICE_HI.toLocaleString()}`
    : "All sales";
}
