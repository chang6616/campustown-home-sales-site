// Entry point: load the data, wire up the filter bar, render every view.
import { loadData, median, ppsf, hasDom, fmt, $, esc } from "./util.js?v=20261211a";
import { state, DEFAULTS, readURL, set, onChange, reset, filterRows, locLabel, describePriceScope } from "./state.js?v=20261211a";
import { rerenderAll } from "./charts.js?v=20261211a";

const views = []; // functions(data, patch) re-run when filters change
export const addView = (fn) => views.push(fn);

async function start() {
  readURL();
  let data;
  try {
    data = await loadData();
  } catch (err) {
    $("#loading").textContent = "Sorry, the data could not be loaded. Please reload the page. (" + err.message + ")";
    return;
  }
  window.__data = data; // handy for checking numbers in the browser console

  setupTheme();
  setupFilters(data);
  addView(renderKpis);

  // Show the page first: the map needs a visible container to measure.
  $("#loading").hidden = true;
  $("#filters").hidden = false;
  $("#main").hidden = false;

  // Sections register themselves; loaded after the data so they can use it.
  const mods = await Promise.all([
    import("./fixed.js?v=20261211a").catch(() => null),
    import("./live.js?v=20261211a").catch(() => null),
    import("./explore.js?v=20261211a").catch(() => null),
    import("./insights.js?v=20261211a").catch(() => null),
  ]);
  for (const m of mods) if (m && m.init) m.init(data, { addView });

  renderAll(data, {});
  rerenderAll();
  // Charts measure their labels; draw again once the site font has loaded.
  if (document.fonts) document.fonts.ready.then(rerenderAll);
  onChange((patch) => renderAll(data, patch));
}

function renderAll(data, patch) {
  for (const v of views) v(data, patch);
}

// ---- Theme -------------------------------------------------------------------
function setupTheme() {
  const btn = $("#theme-toggle");
  const label = () => btn.setAttribute("aria-label", document.documentElement.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  label();
  btn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme-choice", next); } catch (e) { /* storage may be unavailable */ }
    label();
    rerenderAll();
    document.dispatchEvent(new CustomEvent("themechange"));
  });
}

// ---- Filter bar --------------------------------------------------------------
function setupFilters(data) {
  const loc = $("#f-loc");
  loc.innerHTML =
    `<option value="">All areas</option>` +
    `<optgroup label="Campus areas">${data.areas.map((a) => `<option value="a:${esc(a)}">${esc(a)}</option>`).join("")}</optgroup>` +
    `<optgroup label="Cities">${data.cities.map((c) => `<option value="c:${esc(c)}">${esc(c)}</option>`).join("")}</optgroup>`;

  const years = [...new Set(data.rows.map((r) => r.year).filter(Boolean))].sort();
  $("#f-year").insertAdjacentHTML("beforeend", years.map((y) => `<option>${y}</option>`).join(""));

  const simple = { "f-loc": "loc", "f-year": "year", "f-beds": "beds", "f-pmin": "pmin", "f-pmax": "pmax", "f-fireplace": "fireplace", "f-basement": "basement", "f-garage": "garage" };
  for (const [id, key] of Object.entries(simple)) {
    const el = $("#" + id);
    el.addEventListener("change", () => set({ [key]: el.value.trim() }));
  }

  // Distance: slider and number inputs stay in sync.
  const rMin = $("#f-dmin-r"), rMax = $("#f-dmax-r"), nMin = $("#f-dmin"), nMax = $("#f-dmax");
  const fill = document.createElement("div");
  fill.className = "fill";
  $("#dist-range").prepend(fill);
  const MAX = 15.2;
  const clamp = (v) => Math.min(MAX, Math.max(0, v));
  const setDist = (lo, hi, from) => {
    lo = clamp(lo); hi = clamp(hi);
    if (lo > hi) { if (from === "min") hi = lo; else lo = hi; }
    set({ dmin: String(+lo.toFixed(1)), dmax: String(+hi.toFixed(1)) });
  };
  rMin.addEventListener("input", () => setDist(+rMin.value, +rMax.value, "min"));
  rMax.addEventListener("input", () => setDist(+rMin.value, +rMax.value, "max"));
  nMin.addEventListener("change", () => setDist(nMin.value === "" ? 0 : +nMin.value, +state.dmax, "min"));
  nMax.addEventListener("change", () => setDist(+state.dmin, nMax.value === "" ? MAX : +nMax.value, "max"));

  const sync = () => {
    for (const [id, key] of Object.entries(simple)) {
      const el = $("#" + id);
      if (el.value !== state[key]) el.value = state[key];
    }
    rMin.value = nMin.value = state.dmin;
    rMax.value = nMax.value = state.dmax;
    fill.style.left = (state.dmin / MAX) * 100 + "%";
    fill.style.right = 100 - (state.dmax / MAX) * 100 + "%";
  };
  sync();
  onChange(sync);

  // Phones: the filter bar collapses behind a "Filters" button.
  const toggle = $("#filter-toggle");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    $("#filters").classList.toggle("open", open);
  });
  const countActive = () => {
    const keys = ["loc", "year", "beds", "pmin", "pmax", "fireplace", "basement", "garage"];
    let n = keys.filter((k) => state[k] !== DEFAULTS[k]).length;
    if (state.dmin !== DEFAULTS.dmin || state.dmax !== DEFAULTS.dmax) n++;
    $("#filter-count").textContent = n;
    $("#filter-count").hidden = !n;
    $("#filter-summary").textContent = n ? `${n} filter${n > 1 ? "s" : ""} on` : "All sales";
  };
  countActive();
  onChange(countActive);

  $("#f-reset").addEventListener("click", () => reset());
  $("#f-copy").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      btn.textContent = "Link copied";
    } catch {
      btn.textContent = "Copy from the address bar";
    }
    setTimeout(() => (btn.textContent = "Copy link"), 1800);
  });
}

// ---- Key numbers -------------------------------------------------------------
function renderKpis(data) {
  const rows = filterRows(data.rows);
  $("#kpi-scope").textContent = `${locLabel(state.loc)} · ${describePriceScope()} · matching the filters above.`;
  const box = $("#kpis");
  if (!rows.length) {
    box.innerHTML = `<div class="empty" style="grid-column:1/-1">No sales match these filters. Try widening the price or distance range, or press Reset.</div>`;
    return;
  }
  const dom = rows.filter(hasDom);
  const pp = rows.map(ppsf).filter((v) => v !== null);
  const kpi = (label, value, sub) => `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;
  box.innerHTML =
    kpi("Sales", fmt.int(rows.length), `of ${fmt.int(data.rows.length)} in the dataset`) +
    kpi("Median sale price", fmt.usd(median(rows.map((r) => r.price))), "half sold for more, half for less") +
    kpi("Median price per sq ft", fmt.usd(median(pp)), `${fmt.int(pp.length)} sales with living area`) +
    kpi("Median days on market", fmt.days(median(dom.map((r) => r.dom))), `${fmt.int(dom.length)} sales with list and contract dates`);
}

start();
