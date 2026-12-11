// Q7 to Q10: answers computed live from the visitor's own settings.
// Each question has its own controls (saved in the page address too).
import { RULES, PRICE_LO, PRICE_HI, inScope, hasDom, median, groupBy, winners, fmt, listJoin, $, esc } from "./util.js?v=20261211a";
import { state, set, onChange } from "./state.js?v=20261211a";
import { chart, hbar, lollipop, valueAxis, categoryAxis, isNarrow } from "./charts.js?v=20261211a";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const charts = {};
const live = (window.__live = {}); // read by checks/site_vs_key.py

export function init(data, { addView }) {
  const years = [...new Set(data.rows.map((r) => r.year).filter(Boolean))].sort();
  const opt = (v, label = v) => `<option value="${esc(v)}">${esc(label)}</option>`;

  $("#live-questions").innerHTML = `
    ${block("q7", "Q7. For a chosen number of bedrooms, which city has the lowest median sale price?", `
      <label class="field"><span>Bedrooms (exactly)</span><input type="number" id="q7beds" min="0" step="1" inputmode="numeric"></label>`)}
    ${block("q8", "Q8. For a chosen price range, which city has the shortest median days on market?", `
      <label class="field"><span>Minimum price ($)</span><input type="number" id="q8min" min="0" step="1000" inputmode="numeric"></label>
      <label class="field"><span>Maximum price ($)</span><input type="number" id="q8max" min="0" step="1000" inputmode="numeric"></label>`)}
    ${block("q9", "Q9. How many sales were recorded in each month, for a chosen city and year?", `
      <label class="field"><span>City</span><select id="q9city">${data.cities.map((c) => opt(c)).join("")}</select></label>
      <label class="field"><span>Year</span><select id="q9year">${years.map((y) => opt(y)).join("")}</select></label>`)}
    ${block("q10", "Q10. Within a budget, how far from campus are the homes you could buy?", `
      <label class="field"><span>Campus area</span><select id="q10area">${data.areas.map((a) => opt(a)).join("")}</select></label>
      <label class="field"><span>Maximum budget ($)</span><input type="number" id="q10budget" min="0" step="1000" inputmode="numeric"></label>
      <label class="field"><span>Minimum bedrooms</span><input type="number" id="q10beds" min="0" step="1" inputmode="numeric"></label>`)}
  `;

  const keys = ["q7beds", "q8min", "q8max", "q9city", "q9year", "q10area", "q10budget", "q10beds"];
  for (const k of keys) {
    const el = $("#" + k);
    el.value = state[k];
    const ev = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(ev, () => set({ [k]: el.value.trim() }));
  }
  onChange((patch) => { for (const k of keys) if (k in patch && document.activeElement !== $("#" + k)) $("#" + k).value = state[k]; });

  const renders = { q7: () => q7(data), q8: () => q8(data), q9: () => q9(data), q10: () => q10(data) };
  addView((_, patch) => {
    const all = !patch || !Object.keys(patch).length;
    for (const [q, fn] of Object.entries(renders)) {
      if (all || Object.keys(patch).some((k) => k.startsWith(q))) fn();
    }
  });
}

function block(id, title, controls) {
  return `
    <article class="question" id="${id}" aria-labelledby="${id}-h">
      <h3 id="${id}-h"><span class="qnum">${title.slice(0, title.indexOf("."))}</span><span>${esc(title.slice(title.indexOf(".") + 2))}</span></h3>
      <div class="q-controls">${controls}</div>
      <div class="answer" id="${id}-answer" aria-live="polite"></div>
      <figure class="chart-box">
        <figcaption class="chart-title" id="${id}-title"></figcaption>
        <div class="empty" id="${id}-empty" hidden></div>
        <div class="chart" id="${id}-chart" role="img" aria-labelledby="${id}-title"></div>
        <p class="chart-note" id="${id}-note"></p>
      </figure>
    </article>`;
}

// Show a chart, or a friendly message instead of an empty one.
function draw(id, build) {
  const el = $(`#${id}-chart`);
  const empty = $(`#${id}-empty`);
  if (!build) {
    el.hidden = true;
    empty.hidden = false;
    return;
  }
  el.hidden = false;
  empty.hidden = true;
  if (charts[id]) charts[id].update(build);
  else charts[id] = chart(el, build);
}

function showEmpty(id, answer, message) {
  live[id] = id === "q10" ? { n: 0, median: null } : id === "q9" ? Array(12).fill(0) : [];
  $(`#${id}-answer`).innerHTML = `<p>${answer}</p>`;
  $(`#${id}-empty`).textContent = message;
  $(`#${id}-note`).textContent = "";
  draw(id, null);
}

const int = (s) => (s === "" || s === null || !/^-?\d+(\.\d+)?$/.test(String(s).trim()) ? null : Number(s));
const scopeNote = () => (RULES.priceScope ? "Only sales from $10,000 to $5,000,000 count, whatever amount you type." : "All sales count (no price rule).");

// Effective price range: what the visitor typed, never wider than the price scope.
function priceRange(min, max) {
  let lo = min ?? 0;
  let hi = max ?? Infinity;
  if (RULES.priceScope) {
    lo = Math.max(lo, PRICE_LO);
    hi = Math.min(hi, PRICE_HI);
  }
  return [lo, hi];
}

function zeroNote(all, present) {
  const missing = all.filter((c) => !present.has(c));
  return missing.length ? ` 0 sales, so not shown: ${missing.join(", ")}.` : "";
}

// ---- Q7 -----------------------------------------------------------------------
function q7(data) {
  const beds = int(state.q7beds);
  if (beds === null || beds < 0 || !Number.isInteger(beds)) {
    return showEmpty("q7", "Enter a whole number of bedrooms to see the answer.", "Enter a number of bedrooms above.");
  }
  const rows = data.rows.filter((r) => inScope(r) && r.beds === beds);
  $("#q7-title").textContent = `Median sale price by city, homes with exactly ${beds} bedroom${beds === 1 ? "" : "s"}`;
  if (!rows.length) {
    return showEmpty("q7", `No city has a sale with exactly <strong>${beds}</strong> bedroom${beds === 1 ? "" : "s"}${RULES.priceScope ? " in the price scope" : ""}: 0 sales in all 18 cities.`, "No sales match this number of bedrooms. Try 1 to 6.");
  }
  const items = [...groupBy(rows, "city")].map(([city, rs]) => ({ city, med: median(rs.map((r) => r.price)), n: rs.length }))
    .sort((a, b) => a.med - b.med || a.city.localeCompare(b.city));
  live.q7 = items.map((d) => ({ name: d.city, median: d.med, n: d.n }));
  const low = winners(items, (d) => d.med, "min");
  const zero = zeroNote(data.cities, new Set(items.map((d) => d.city)));
  $("#q7-answer").innerHTML = `<p>For homes with exactly <strong>${beds}</strong> bedroom${beds === 1 ? "" : "s"}, ${low.length > 1 ? `${listJoin(low.map((d) => `<strong>${d.city}</strong> (${fmt.sales(d.n)})`))} tie for` : `<strong>${low[0].city}</strong> (${fmt.sales(low[0].n)}) has`} the lowest median sale price: <strong>${fmt.usd(low[0].med)}</strong>. The highest is ${items.at(-1).city} at ${fmt.usd(items.at(-1).med)} (${fmt.sales(items.at(-1).n)}).${low[0].n < 10 ? " Few sales back this median, so treat it with care." : ""}</p>`;
  $("#q7-note").textContent = `${fmt.int(rows.length)} sales in ${items.length} cities. ${scopeNote()}${zero}`;
  draw("q7", (p) => hbar(p, {
    items: items.map((d) => ({ label: d.city, value: d.med, text: `${fmt.usd(d.med)}  · ${fmt.int(d.n)}`, color: low.includes(d) ? p.accent : p.mark, tip: `<b>${d.city}</b><br>Median ${fmt.usd(d.med)}<br>${fmt.sales(d.n)}` })),
    xName: "Median sale price (label: price · number of sales)",
    yName: "City",
    fmt: fmt.usd,
    axisFmt: fmt.usdK,
  }));
}

// ---- Q8 -----------------------------------------------------------------------
function q8(data) {
  const min = int(state.q8min), max = int(state.q8max);
  if ((state.q8min !== "" && min === null) || (state.q8max !== "" && max === null)) {
    return showEmpty("q8", "Enter the price range as whole dollars, for example 200000 and 400000.", "Enter a valid price range above.");
  }
  if (min !== null && max !== null && min > max) {
    return showEmpty("q8", "The minimum price is above the maximum. Swap them to see the answer.", "The minimum price is above the maximum.");
  }
  const [lo, hi] = priceRange(min, max);
  const rangeText = `${min === null ? "any price" : fmt.usd(min)} to ${max === null ? "any price" : fmt.usd(max)}`;
  $("#q8-title").textContent = `Median days on market by city, sales from ${rangeText}`;
  const rows = data.rows.filter((r) => inScope(r) && r.price >= lo && r.price <= hi && hasDom(r));
  if (!rows.length) {
    return showEmpty("q8", `No sales from ${rangeText} have both a list date and a contract date${RULES.priceScope ? " within the price scope" : ""}.`, "No sales match this price range. Try a wider range.");
  }
  const items = [...groupBy(rows, "city")].map(([city, rs]) => ({ city, med: median(rs.map((r) => r.dom)), n: rs.length }))
    .sort((a, b) => a.med - b.med || a.city.localeCompare(b.city));
  live.q8 = items.map((d) => ({ name: d.city, median: d.med, n: d.n }));
  const fast = winners(items, (d) => d.med, "min");
  const capped = RULES.priceScope && (max === null || max > PRICE_HI) ? ` Prices above $5,000,000 are never counted.` : "";
  $("#q8-answer").innerHTML = `<p>For sales from ${rangeText}, ${fast.length > 1 ? `${listJoin(fast.map((d) => `<strong>${d.city}</strong> (${fmt.sales(d.n)})`))} tie for` : `<strong>${fast[0].city}</strong> (${fmt.sales(fast[0].n)}) has`} the shortest median days on market: <strong>${fmt.days(fast[0].med)}</strong>. The longest is ${items.at(-1).city} at ${fmt.days(items.at(-1).med)} (${fmt.sales(items.at(-1).n)}).${capped}</p>`;
  $("#q8-note").textContent = `${fmt.int(rows.length)} sales with both a list and a contract date. Days on market = contract date − list date.${zeroNote(data.cities, new Set(items.map((d) => d.city)))}`;
  draw("q8", (p) => lollipop(p, {
    items: items.map((d) => ({ label: d.city, value: d.med, text: `${fmt.days(d.med)}  · ${fmt.int(d.n)}`, color: fast.includes(d) ? p.accent : p.mark, tip: `<b>${d.city}</b><br>Median ${fmt.days(d.med)}<br>${fmt.sales(d.n)} used` })),
    xName: "Median days on market (label: days · number of sales)",
    yName: "City",
    fmt: fmt.days,
    axisFmt: (v) => v,
  }));
}

// ---- Q9 -----------------------------------------------------------------------
function q9(data) {
  const city = state.q9city, year = int(state.q9year);
  // All rows with a sale date: no price rule here.
  const rows = data.rows.filter((r) => r.city === city && r.year === year);
  const counts = MONTHS.map((_, i) => rows.filter((r) => r.month === i + 1).length);
  $("#q9-title").textContent = `Sales by month, ${city}, ${year}`;
  if (!rows.length) {
    return showEmpty("q9", `${esc(city)} has no recorded sales in ${year}.`, "No sales recorded for this city and year.");
  }
  live.q9 = counts;
  const max = Math.max(...counts);
  const peak = MONTHS.filter((_, i) => counts[i] === max);
  $("#q9-answer").innerHTML = `<p><strong>${fmt.int(rows.length)}</strong> sales were recorded in ${esc(city)} in ${year}. The busiest month was <strong>${listJoin(peak)}</strong>, with <strong>${fmt.int(max)}</strong> sales${peak.length > 1 ? " each" : ""}.</p>
    <p class="months">${MONTHS.map((m, i) => `<span>${m.slice(0, 3)} <b>${counts[i]}</b></span>`).join("")}</p>`;
  $("#q9-note").textContent = `All sales with a sale (closing) date, no price rule.${year === Math.max(...data.rows.map((r) => r.year || 0)) ? " The data was collected in March 2026, so later months of 2026 are empty." : ""}`;
  draw("q9", (p) => {
    const narrow = isNarrow();
    return {
      height: 300,
      grid: { left: 8, right: 8, top: 24, bottom: 40, containLabel: true },
      xAxis: categoryAxis(p, MONTHS.map((m) => m.slice(0, 3)), { name: `Month of sale, ${year}`, nameLocation: "middle", nameGap: 28, nameTextStyle: { color: p.muted, fontSize: 12 }, axisLabel: { color: p.ink, fontSize: narrow ? 10 : 12, interval: 0 } }),
      yAxis: valueAxis(p, "Sales", (v) => v, { nameGap: 36, minInterval: 1 }),
      tooltip: { formatter: (x) => `<b>${MONTHS[x.dataIndex]} ${year}</b><br>${fmt.sales(x.value)}` },
      series: [{
        type: "bar",
        barMaxWidth: 34,
        itemStyle: { borderRadius: [3, 3, 0, 0] },
        emphasis: { itemStyle: { opacity: 0.8 } },
        data: counts.map((c) => ({ value: c, itemStyle: { color: c === max ? p.accent : p.mark } })),
        label: { show: true, position: "top", color: p.ink, fontSize: narrow ? 10 : 12, formatter: (x) => fmt.int(x.value) },
      }],
    };
  });
}

// ---- Q10 ----------------------------------------------------------------------
function q10(data) {
  const area = state.q10area, budget = int(state.q10budget), minBeds = int(state.q10beds);
  if ((state.q10budget !== "" && budget === null) || (state.q10beds !== "" && minBeds === null)) {
    return showEmpty("q10", "Enter the budget in whole dollars and the bedrooms as a whole number.", "Enter a valid budget and number of bedrooms above.");
  }
  const [, hi] = priceRange(null, budget);
  const rows = data.rows.filter((r) => inScope(r) && r.area === area && r.price <= hi && (minBeds === null || r.beds >= minBeds));
  const budgetText = budget === null ? "any budget" : `a budget of ${fmt.usd(budget)}`;
  const bedsText = minBeds === null ? "any number of bedrooms" : `at least ${minBeds} bedroom${minBeds === 1 ? "" : "s"}`;
  $("#q10-title").textContent = `Distance to campus of matching sales, ${area}`;
  if (!rows.length) {
    return showEmpty("q10", `<strong>0 sales</strong> near ${esc(area)} match ${budgetText} and ${bedsText}, so there is no median distance.`, "No sales match these settings. Try a higher budget or fewer bedrooms.");
  }
  const med = median(rows.map((r) => r.miles));
  live.q10 = { n: rows.length, median: med };
  $("#q10-answer").innerHTML = `<p><strong>${fmt.int(rows.length)}</strong> sales near ${esc(area)} meet ${budgetText} and ${bedsText}. Their median distance to campus is <strong>${fmt.miles(med)}</strong>.${RULES.priceScope && budget !== null && budget > PRICE_HI ? " Sales above $5,000,000 are never counted." : ""}</p>`;
  $("#q10-note").textContent = `Straight-line miles from each home to the campus landmark (miles_to_campus). ${scopeNote()} Bins are half a mile wide; the line marks the median.`;
  const step = 0.5;
  const nb = Math.max(1, Math.ceil(Math.max(...rows.map((r) => r.miles)) / step));
  const bins = Array.from({ length: nb }, () => 0);
  for (const r of rows) bins[Math.min(nb - 1, Math.floor(r.miles / step))]++;
  draw("q10", (p) => ({
    height: 300,
    grid: { left: 8, right: 16, top: 34, bottom: 40, containLabel: true },
    xAxis: valueAxis(p, "Miles to campus", (v) => v, { min: 0, max: nb * step, interval: nb * step > 8 ? 2 : 1, splitLine: { show: false } }),
    yAxis: valueAxis(p, "Sales", (v) => v, { nameGap: 36, minInterval: 1 }),
    tooltip: { formatter: (x) => (x.seriesType === "custom" ? `<b>${(x.dataIndex * step).toFixed(1)}–${((x.dataIndex + 1) * step).toFixed(1)} mi</b><br>${fmt.sales(bins[x.dataIndex])}` : `Median ${fmt.miles(med)}`) },
    series: [{
      type: "custom",
      data: bins.map((c, i) => [i * step, (i + 1) * step, c]),
      encode: { x: [0, 1], y: 2 },
      renderItem: (params, api) => {
        const a = api.coord([api.value(0), api.value(2)]);
        const b = api.coord([api.value(1), 0]);
        const contains = med >= api.value(0) && med < api.value(1);
        return { type: "rect", shape: { x: a[0] + 1, y: a[1], width: Math.max(1, b[0] - a[0] - 2), height: b[1] - a[1], r: [2, 2, 0, 0] }, style: { fill: contains ? p.accent : p.mark }, emphasis: { style: { opacity: 0.8 } } };
      },
      markLine: {
        silent: true,
        symbol: "none",
        lineStyle: { color: p.ink, type: "dashed", width: 1.5 },
        label: { formatter: `Median ${fmt.miles(med)}`, color: p.ink, fontSize: 12, fontWeight: 600, position: "end", fontFamily: p.font },
        data: [{ xAxis: med }],
      },
    }],
  }));
}
