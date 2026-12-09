// Explore section: map filter, side-by-side comparison, sortable table.
// All three follow the filter bar.
/* global L */
import { median, ppsf, hasDom, groupBy, fmt, $, esc, short } from "./util.js?v=20261208a";
import { state, set, filterRows, locMatch, locLabel } from "./state.js?v=20261208a";

export function init(data, { addView }) {
  $("#explore").innerHTML = `
    <div class="map-wrap">
      <div class="block-head">
        <h3 id="map-h">Map: click a campus area to filter the page</h3>
        <button id="map-clear" class="btn" type="button" hidden>Show all areas</button>
      </div>
      <div id="map" role="region" aria-labelledby="map-h"></div>
      <p class="chart-note" id="map-note">Each circle is a campus area, placed at the median latitude and longitude of its sales. Its shade shows the median sale price of the sales that match the filters (the legend shows the scale), and its size shows how many there are. A thick outline marks the selected area. Click a circle to filter the page; click it again to clear.</p>
    </div>

    <div class="compare" aria-labelledby="cmp-h">
      <div class="block-head"><h3 id="cmp-h">Compare two areas side by side</h3></div>
      <p class="section-note">Uses the filters above except Area, so you can pick any two places.</p>
      <div class="cmp-pickers">
        <label class="field"><span>First area</span><select id="cmpA"></select></label>
        <label class="field"><span>Second area</span><select id="cmpB"></select></label>
      </div>
      <div class="cmp-grid" id="cmp-grid"></div>
    </div>

    <div class="table-block">
      <div class="block-head">
        <h3 id="tbl-h">Results table</h3>
        <div class="seg" role="group" aria-label="Group the table by">
          <button type="button" class="seg-btn" data-group="city" aria-pressed="true">By city</button>
          <button type="button" class="seg-btn" data-group="area" aria-pressed="false">By campus area</button>
        </div>
      </div>
      <p class="section-note">Click a column heading to sort. Follows all the filters above.</p>
      <div class="table-scroll"><table id="results" aria-labelledby="tbl-h"></table></div>
    </div>`;

  setupMap(data);
  setupCompare(data);
  setupTable();
  addView(() => {
    renderMap(data);
    renderCompare(data);
    renderTable(data);
  });
}

// ---- Map ---------------------------------------------------------------------
let map, tiles, markers = new Map(), dotsLayer, areaInfo, legend;
// Background map tiles. Neither source needs an API key. If the first one
// fails to load, the map switches to the next. (CARTO, used before, now shows
// "API KEY REQUIRED" on its tiles.)
const BASEMAPS = [
  {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    maxNativeZoom: 16,
    attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    maxNativeZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
];

function setupMap(data) {
  // Each campus area sits at the median latitude and longitude of its sales.
  areaInfo = [...groupBy(data.rows, "area")].map(([area, rs]) => ({ area, lat: median(rs.map((r) => r.lat)), lon: median(rs.map((r) => r.lon)) }));
  map = L.map("map", { scrollWheelZoom: false, zoomSnap: 0.25 }).setView([38.5, -92], 4);
  addBasemap(0);
  dotsLayer = L.layerGroup().addTo(map);
  const renderer = L.svg();
  for (const a of areaInfo) {
    const m = L.circleMarker([a.lat, a.lon], { renderer, radius: 10, weight: 2, fillOpacity: 0.85 })
      .addTo(map)
      .on("click", () => set({ loc: state.loc === "a:" + a.area ? "" : "a:" + a.area }));
    m.bindTooltip("", { direction: "top", offset: [0, -8] });
    markers.set(a.area, m);
  }
  map.fitBounds(areaInfo.map((a) => [a.lat, a.lon]), { padding: [30, 30] });
  $("#map-clear").addEventListener("click", () => set({ loc: "" }));
  legend = L.control({ position: "bottomleft" });
  legend.onAdd = () => {
    const div = L.DomUtil.create("div", "map-legend");
    L.DomEvent.disableClickPropagation(div);
    return div;
  };
  legend.addTo(map);
  document.addEventListener("themechange", () => data_ && renderMap(data_));
  new ResizeObserver(() => map.invalidateSize()).observe($("#map"));
}

function addBasemap(i) {
  const b = BASEMAPS[i];
  if (tiles) map.removeLayer(tiles);
  let loaded = 0, failed = 0;
  tiles = L.tileLayer(b.url, { maxZoom: 18, maxNativeZoom: b.maxNativeZoom, attribution: b.attribution })
    .on("tileload", () => loaded++)
    .on("tileerror", () => {
      // Several failures and nothing loaded: try the next source.
      if (++failed >= 3 && loaded === 0 && i + 1 < BASEMAPS.length) addBasemap(i + 1);
    })
    .addTo(map);
}
let data_ = null;
let lastFocus = null;

function renderLegend({ lo, hi, pMin, pMax, n, any }) {
  const div = legend.getContainer();
  if (!any) {
    div.innerHTML = `<div class="ml-title">Median sale price</div><div class="ml-none">No sales match the filters</div>`;
    return;
  }
  div.innerHTML = `
    <div class="ml-title">Median sale price</div>
    <div class="ml-bar" style="background:linear-gradient(90deg, ${lo}, ${hi})"></div>
    <div class="ml-ends"><span>${fmt.usd(pMin)}</span><span>${n > 1 ? fmt.usd(pMax) : ""}</span></div>
    <div class="ml-keys">
      <span><i class="ml-sel"></i>Selected area</span>
      <span><svg class="ml-size" viewBox="0 0 22 14" aria-hidden="true"><circle cx="4" cy="9" r="3"/><circle cx="15" cy="7" r="5.5"/></svg>Size = number of sales</span>
    </div>`;
}

// Sequential color scale: light-to-dark shades of the accent color.
// The two ends come from CSS (--seq-lo, --seq-hi), so they follow the theme.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function seqColor(t, lo, hi) {
  const a = hex(lo), b = hex(hi);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function renderMap(data) {
  data_ = data;
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(n).trim();
  const lo = v("--seq-lo"), hi = v("--seq-hi"), ink = v("--ink"), edge = v("--seq-edge");
  const rows = filterRows(data.rows, { ignoreLoc: true });
  const sel = locMatch(state.loc);
  const byArea = groupBy(rows, "area");
  const maxN = Math.max(1, ...[...byArea.values()].map((x) => x.length));
  // Median sale price of each campus area, for the current filters (Area aside).
  const med = new Map([...byArea].map(([a, rs]) => [a, median(rs.map((r) => r.price))]));
  const vals = [...med.values()];
  const pMin = Math.min(...vals), pMax = Math.max(...vals);
  const tOf = (p) => (pMax > pMin ? (p - pMin) / (pMax - pMin) : 0.5);
  // Which areas are selected: the campus area itself, or the area of a chosen city.
  const selAreas = new Set(state.loc ? rows.filter(sel).map((r) => r.area) : []);
  if (state.loc.startsWith("a:")) selAreas.add(state.loc.slice(2));
  for (const a of areaInfo) {
    const rs = byArea.get(a.area) || [];
    const on = selAreas.has(a.area);
    const m = markers.get(a.area);
    m.setRadius(rs.length ? 6 + 16 * Math.sqrt(rs.length / maxN) : 4);
    m.setStyle(rs.length
      ? { fillColor: seqColor(tOf(med.get(a.area)), lo, hi), fillOpacity: 0.92, color: on ? ink : edge, weight: on ? 4 : 1.2, dashArray: null }
      : { fillColor: edge, fillOpacity: 0, color: on ? ink : edge, weight: on ? 3 : 1.2, dashArray: "2 3" });
    m.setTooltipContent(`<b>${esc(a.area)}</b>${on ? " (selected)" : ""}<br>${fmt.sales(rs.length)}${rs.length ? ` · median ${fmt.usd(med.get(a.area))}` : ""}`);
    if (on) m.bringToFront();
  }
  renderLegend({ lo, hi, pMin, pMax, n: vals.length, any: rows.length > 0 });
  // When an area is chosen, show its matching sales as small dots and zoom in.
  dotsLayer.clearLayers();
  $("#map-clear").hidden = !state.loc;
  if (state.loc) {
    const chosen = rows.filter(sel);
    const r = L.canvas({ padding: 0.3 });
    for (const s of chosen) L.circleMarker([s.lat, s.lon], { renderer: r, radius: 2, stroke: false, fillColor: edge, fillOpacity: 0.35, interactive: false }).addTo(dotsLayer);
    if (state.loc !== lastFocus && chosen.length) {
      map.flyToBounds(chosen.map((s) => [s.lat, s.lon]), { padding: [24, 24], maxZoom: 12, duration: 0.6 });
    }
  } else if (lastFocus) {
    map.flyToBounds(areaInfo.map((a) => [a.lat, a.lon]), { padding: [30, 30], duration: 0.6 });
  }
  lastFocus = state.loc || null;
}

// ---- Comparison -------------------------------------------------------------------
function setupCompare(data) {
  const opts = `<optgroup label="Campus areas">${data.areas.map((a) => `<option value="a:${esc(a)}">${esc(a)}</option>`).join("")}</optgroup>` +
    `<optgroup label="Cities">${data.cities.map((c) => `<option value="c:${esc(c)}">${esc(c)}</option>`).join("")}</optgroup>`;
  for (const k of ["cmpA", "cmpB"]) {
    const el = $("#" + k);
    el.innerHTML = opts;
    el.addEventListener("change", () => set({ [k]: el.value }));
  }
}

function stats(rows) {
  const dom = rows.filter(hasDom);
  const pp = rows.map(ppsf).filter((v) => v !== null);
  return {
    n: rows.length,
    price: median(rows.map((r) => r.price)),
    ppsf: median(pp),
    dom: median(dom.map((r) => r.dom)),
    miles: median(rows.map((r) => r.miles)),
  };
}

function renderCompare(data) {
  $("#cmpA").value = state.cmpA;
  $("#cmpB").value = state.cmpB;
  const base = filterRows(data.rows, { ignoreLoc: true });
  const A = stats(base.filter(locMatch(state.cmpA)));
  const B = stats(base.filter(locMatch(state.cmpB)));
  const metrics = [
    ["Sales", "n", fmt.int],
    ["Median sale price", "price", fmt.usd],
    ["Median price per sq ft", "ppsf", fmt.usd],
    ["Median days on market", "dom", fmt.days],
    ["Median miles to campus", "miles", fmt.miles],
  ];
  const card = (loc, s) => `
    <div class="cmp-card">
      <h4>${esc(locLabel(loc))}</h4>
      ${s.n === 0 ? `<p class="empty">No sales match the filters here.</p>` : `<dl>${metrics.map(([label, k, f]) => `<div class="cmp-row"><dt>${label}</dt><dd>${f(s[k])}</dd></div>`).join("")}</dl>`}
    </div>`;
  $("#cmp-grid").innerHTML = card(state.cmpA, A) + card(state.cmpB, B);
}

// ---- Sortable table ---------------------------------------------------------------
let group = "city";
let sortKey = "n";
let sortDir = "desc";
const COLS = [
  { key: "name", label: "Name", fmt: (v) => esc(v), num: false },
  { key: "n", label: "Sales", fmt: fmt.int, num: true },
  { key: "price", label: "Median sale price", fmt: fmt.usd, num: true },
  { key: "ppsf", label: "Median price per sq ft", fmt: fmt.usd, num: true },
  { key: "dom", label: "Median days on market", fmt: (v) => (v === null ? "n/a" : fmt.one(v).replace(/\.0$/, "")), num: true },
  { key: "miles", label: "Median miles to campus", fmt: (v) => (v === null ? "n/a" : v.toFixed(2)), num: true },
];

function setupTable() {
  for (const b of document.querySelectorAll(".seg-btn")) {
    b.addEventListener("click", () => {
      group = b.dataset.group;
      for (const x of document.querySelectorAll(".seg-btn")) x.setAttribute("aria-pressed", String(x === b));
      renderTable(data_);
    });
  }
  $("#results").addEventListener("click", (e) => {
    const th = e.target.closest("button[data-key]");
    if (!th) return;
    const k = th.dataset.key;
    if (k === sortKey) sortDir = sortDir === "asc" ? "desc" : "asc";
    else { sortKey = k; sortDir = k === "name" ? "asc" : "desc"; }
    renderTable(data_);
    $(`#results button[data-key="${k}"]`).focus();
  });
}

function renderTable(data) {
  data_ = data;
  const rows = filterRows(data.rows);
  const tbl = $("#results");
  const list = [...groupBy(rows, group)].map(([name, rs]) => ({ name: group === "area" ? name : name, ...stats(rs) }));
  const dir = sortDir === "asc" ? 1 : -1;
  list.sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x === null) return 1;
    if (y === null) return -1;
    return (typeof x === "string" ? x.localeCompare(y) : x - y) * dir;
  });
  // Sort icon: both chevrons when unsorted, one highlighted chevron when sorted.
  const icon = (k) => {
    const on = k === sortKey;
    const up = on && sortDir === "asc", down = on && sortDir === "desc";
    return `<svg class="sort-icon${on ? " on" : ""}" viewBox="0 0 12 16" aria-hidden="true"><path class="${up ? "act" : ""}" d="M2.5 6.5 6 3l3.5 3.5"/><path class="${down ? "act" : ""}" d="M2.5 9.5 6 13l3.5-3.5"/></svg>`;
  };
  tbl.innerHTML = `
    <thead><tr>${COLS.map((c) => `<th scope="col" class="${c.num ? "num" : ""}" aria-sort="${c.key === sortKey ? (sortDir === "asc" ? "ascending" : "descending") : "none"}"><button type="button" data-key="${c.key}"><span>${c.key === "name" ? (group === "area" ? "Campus area" : "City") : c.label}</span>${icon(c.key)}</button></th>`).join("")}</tr></thead>
    <tbody>${list.length ? list.map((r) => `<tr>${COLS.map((c) => `<td class="${c.num ? "num" : ""}" data-label="${c.key === "name" ? (group === "area" ? "Campus area" : "City") : c.label}">${c.fmt(r[c.key])}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${COLS.length}" class="empty-cell">No sales match these filters.</td></tr>`}</tbody>`;
}
