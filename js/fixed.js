// Q1 to Q6: always the full dataset. The filter bar never changes these.
import { RULES, inScope, hasDom, median, mean, sum, groupBy, winners, fmt, listJoin, short, $, esc } from "./util.js?v=20261211a";
import { chart, hbar, lollipop, valueAxis, categoryAxis, yTitle, isNarrow } from "./charts.js?v=20261211a";

const QUESTIONS = [
  ["q1", "Q1. Which city has the highest median sale price?"],
  ["q2", "Q2. Which city's mean sale price is furthest above its median?"],
  ["q3", "Q3. Which cities change rank when the price scope is applied?"],
  ["q4", "Q4. How did each campus area's median sale price change from 2024 to 2025?"],
  ["q5", "Q5. Where do homes sell slowest and fastest?"],
  ["q6", "Q6. Where is the property tax burden highest and lowest?"],
];

// Computed tables, exposed so checks/site_vs_key.py can compare them with the answer key.
export const answers = (window.__answers = {});

export function init(data) {
  const host = $("#fixed-questions");
  host.innerHTML = QUESTIONS.map(([id, title]) => `
    <article class="question" id="${id}" aria-labelledby="${id}-h">
      <h3 id="${id}-h"><span class="qnum">${title.slice(0, title.indexOf("."))}</span><span>${esc(title.slice(title.indexOf(".") + 2))}</span></h3>
      <div class="answer" id="${id}-answer"></div>
      <figure class="chart-box">
        <figcaption class="chart-title" id="${id}-title"></figcaption>
        <div class="chart" id="${id}-chart" role="img" aria-labelledby="${id}-title"></div>
        <p class="chart-note" id="${id}-note"></p>
      </figure>
    </article>`).join("");

  const all = data.rows;
  const scoped = all.filter(inScope);
  q1(scoped);
  q2(all);
  q3(all, scoped);
  q4(scoped);
  q5(scoped);
  q6(scoped);
}

const scopeText = () => (RULES.priceScope ? "sales from $10,000 to $5,000,000" : "sales (no price rule)");

// ---- Q1 --------------------------------------------------------------------
function q1(rows) {
  const items = [...groupBy(rows, "city")].map(([city, rs]) => ({ city, med: median(rs.map((r) => r.price)), n: rs.length }))
    .sort((a, b) => b.med - a.med);
  answers.q1 = items.map((d) => ({ name: d.city, median: d.med, n: d.n }));
  const top = winners(items, (d) => d.med, "max");
  const next = items.find((d) => !top.includes(d));
  $("#q1-answer").innerHTML = `<p><strong>${listJoin(top.map((d) => d.city))}</strong> ${top.length > 1 ? "tie for" : "has"} the highest median sale price, <strong>${fmt.usd(top[0].med)}</strong> (${fmt.sales(top[0].n)}). ${next ? `${next.city} is next at ${fmt.usd(next.med)}.` : ""} The lowest is ${items.at(-1).city} at ${fmt.usd(items.at(-1).med)}.</p>`;
  $("#q1-title").textContent = "Median sale price by city";
  $("#q1-note").textContent = `Based on ${fmt.int(rows.length)} ${scopeText()}. Hover a bar for the number of sales.`;
  chart($("#q1-chart"), (p) => hbar(p, {
    items: items.map((d) => ({ label: d.city, value: d.med, color: top.includes(d) ? p.accent : p.mark, tip: `<b>${d.city}</b><br>Median ${fmt.usd(d.med)}<br>${fmt.sales(d.n)}` })),
    xName: "Median sale price",
    yName: "City",
    fmt: fmt.usd,
    axisFmt: fmt.usdK,
  }));
}

// ---- Q2 --------------------------------------------------------------------
function q2(rows) {
  const items = [...groupBy(rows, "city")].map(([city, rs]) => {
    const prices = rs.map((r) => r.price);
    const med = median(prices), avg = mean(prices);
    return { city, med, avg, gap: ((avg - med) / med) * 100, n: rs.length, rs };
  }).sort((a, b) => b.gap - a.gap);
  answers.q2 = items.map((d) => ({ name: d.city, mean: d.avg, median: d.med, gap: d.gap, n: d.n }));
  const top = winners(items, (d) => +d.gap.toFixed(6), "max");
  const t = top[0];
  // What drives the gap: the largest sale, and the mean without it.
  const sorted = t.rs.map((r) => r.price).sort((a, b) => b - a);
  const big = sorted[0];
  const avgWithout = mean(sorted.slice(1));
  const gapWithout = ((avgWithout - t.med) / t.med) * 100;
  const over5m = t.rs.filter((r) => r.price > 5_000_000).length;
  $("#q2-answer").innerHTML = `<p><strong>${listJoin(top.map((d) => d.city))}</strong>: the mean sale price, <strong>${fmt.usd(t.avg)}</strong>, is <strong>${fmt.pct(t.gap)}</strong> above the median of <strong>${fmt.usd(t.med)}</strong> (all ${fmt.int(t.n)} sales, no price rule). ${items[1] ? `${items[1].city} is second at ${fmt.pct(items[1].gap)}.` : ""}</p>
    <p class="why"><strong>Why:</strong> a mean is pulled up by a few very expensive sales, while the median is not. ${t.city}'s largest recorded sale is ${fmt.usd(big)}, about ${Math.round(big / t.med)} times its median${over5m ? `, one of ${over5m} sale${over5m > 1 ? "s" : ""} there above $5,000,000` : ""}. Without that single sale, the mean would be ${fmt.usd(avgWithout)}, only ${fmt.pct(gapWithout)} above the median.</p>`;
  $("#q2-title").textContent = "Median and mean sale price by city (all rows)";
  $("#q2-note").textContent = "Hollow dot: median. Filled dot: mean. The label is the gap, (mean − median) ÷ median.";
  chart($("#q2-chart"), (p) => dumbbell(p, items, top));
}

function dumbbell(p, items, top) {
  const narrow = isNarrow();
  const hi = Math.max(...items.map((d) => Math.max(d.avg, d.med)));
  return {
    height: items.length * (narrow ? 26 : 28) + 92,
    grid: { left: 8, right: narrow ? 54 : 70, top: 30, bottom: 44, containLabel: true },
    xAxis: valueAxis(p, "Sale price", fmt.usdK, { min: 0, max: Math.ceil(hi / 100000) * 100000 }),
    yAxis: categoryAxis(p, items.map((d) => d.city), { inverse: true, axisLabel: { color: p.ink, fontSize: narrow ? 11 : 12 }, ...yTitle(p, "City") }),
    tooltip: { formatter: (x) => { const d = items[x.dataIndex]; return `<b>${d.city}</b><br>Mean ${fmt.usd(d.avg)}<br>Median ${fmt.usd(d.med)}<br>Gap ${fmt.pct(d.gap)} · ${fmt.sales(d.n)}`; } },
    series: [{
      type: "custom",
      encode: { x: [0, 1], y: 2 },
      data: items.map((d, i) => [d.med, d.avg, i]),
      renderItem: (params, api) => {
        const d = items[params.dataIndex];
        const isTop = top.includes(d);
        const col = isTop ? p.accent : p.mark;
        const a = api.coord([api.value(0), api.value(2)]);
        const b = api.coord([api.value(1), api.value(2)]);
        const right = Math.max(a[0], b[0]);
        return {
          type: "group",
          children: [
            { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: col, lineWidth: 2 } },
            { type: "circle", shape: { cx: a[0], cy: a[1], r: 5 }, style: { fill: p.bg, stroke: isTop ? p.accent : p.muted, lineWidth: 2 } },
            { type: "circle", shape: { cx: b[0], cy: b[1], r: 5 }, style: { fill: isTop ? p.accent : p.muted } },
            { type: "text", x: right + 10, y: a[1], style: { text: fmt.pct(d.gap), fill: isTop ? p.accent : p.ink, fontSize: narrow ? 11 : 12, fontWeight: isTop ? 700 : 400, verticalAlign: "middle", fontFamily: p.font } },
          ],
        };
      },
    }],
  };
}

// ---- Q3 --------------------------------------------------------------------
function rankBy(list, key) {
  const sorted = [...list].sort((a, b) => b[key] - a[key]);
  const ranks = new Map();
  sorted.forEach((d, i) => ranks.set(d.city, i > 0 && d[key] === sorted[i - 1][key] ? ranks.get(sorted[i - 1].city) : i + 1));
  return ranks;
}

function q3(all, scoped) {
  const allMean = new Map([...groupBy(all, "city")].map(([c, rs]) => [c, mean(rs.map((r) => r.price))]));
  const scMean = new Map([...groupBy(scoped, "city")].map(([c, rs]) => [c, mean(rs.map((r) => r.price))]));
  const list = [...allMean.keys()].map((city) => ({ city, a: allMean.get(city), s: scMean.get(city) }));
  const ra = rankBy(list, "a"), rs = rankBy(list, "s");
  for (const d of list) { d.ra = ra.get(d.city); d.rs = rs.get(d.city); d.change = d.ra - d.rs; }
  list.sort((x, y) => x.ra - y.ra);
  answers.q3 = list.map((d) => ({ name: d.city, meanAll: d.a, meanScope: d.s, rankAll: d.ra, rankScope: d.rs, change: d.change }));
  const moved = list.filter((d) => d.change !== 0);
  const describe = (d) => `<strong>${d.city}</strong> ${d.change > 0 ? "moves up" : "drops"} ${Math.abs(d.change)} position${Math.abs(d.change) > 1 ? "s" : ""} (rank ${d.ra} → ${d.rs}; ${Math.round(d.a) === Math.round(d.s) ? `mean unchanged at ${fmt.usd(d.a)}, it moves because a city above it fell` : `mean ${fmt.usd(d.a)} → ${fmt.usd(d.s)}`})`;
  $("#q3-answer").innerHTML = moved.length
    ? `<p>${moved.length} cities change rank: ${listJoin(moved.map(describe))}. The other ${list.length - moved.length} keep their rank.</p>`
    : `<p><strong>No city changes rank.</strong> ${RULES.priceScope ? "" : "(The price scope is not applied yet, so both rankings use all rows.)"}</p>`;
  $("#q3-title").textContent = "Rank by mean sale price: all rows vs. $10,000 to $5,000,000 only";
  $("#q3-note").textContent = "Rank 1 is the highest mean. Colored lines change rank: up in the accent color, down in the second color.";
  chart($("#q3-chart"), (p) => slope(p, list));
}

function slope(p, list) {
  const narrow = isNarrow();
  const n = list.length;
  const colorOf = (d) => (d.change > 0 ? p.accent : d.change < 0 ? p.accent2 : p.mark);
  const fs = narrow ? 10 : 12;
  return {
    height: n * (narrow ? 24 : 26) + 70,
    grid: { left: narrow ? 118 : 170, right: narrow ? 118 : 170, top: 40, bottom: 12 },
    xAxis: { type: "value", min: 0, max: 1, interval: 1, position: "top", axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false },
      axisLabel: { color: p.muted, fontSize: 12, fontWeight: 600, formatter: (v) => (v === 0 ? "Rank: all rows" : "Rank: $10K–$5M") } },
    yAxis: { type: "value", inverse: true, min: 1, max: n, show: false, name: "Rank" },
    tooltip: { formatter: (x) => { const d = list[x.seriesIndex]; return `<b>${d.city}</b><br>All rows: #${d.ra}, mean ${fmt.usd(d.a)}<br>Price scope: #${d.rs}, mean ${fmt.usd(d.s)}`; } },
    series: list.map((d) => ({
      type: "line",
      z: d.change ? 3 : 2,
      data: [{ value: [0, d.ra], label: { position: "left" } }, { value: [1, d.rs], label: { position: "right" } }],
      symbol: "circle",
      symbolSize: 7,
      lineStyle: { color: colorOf(d), width: d.change ? 2.5 : 1.2 },
      itemStyle: { color: colorOf(d) },
      label: {
        show: true,
        fontSize: fs,
        color: d.change ? colorOf(d) : p.ink,
        fontWeight: d.change ? 700 : 400,
        formatter: (x) => (x.dataIndex === 0 ? `${d.city}  ${d.ra}` : `${d.rs}  ${d.city}`),
      },
      emphasis: { focus: "series" },
    })),
  };
}

// ---- Q4 --------------------------------------------------------------------
function q4(rows) {
  const items = [...groupBy(rows.filter((r) => r.year === 2024 || r.year === 2025), "area")].map(([area, rs]) => {
    const m24 = median(rs.filter((r) => r.year === 2024).map((r) => r.price));
    const m25 = median(rs.filter((r) => r.year === 2025).map((r) => r.price));
    return { area, m24, m25, n24: rs.filter((r) => r.year === 2024).length, n25: rs.filter((r) => r.year === 2025).length, chg: ((m25 - m24) / m24) * 100 };
  }).sort((a, b) => b.chg - a.chg);
  answers.q4 = items.map((d) => ({ name: d.area, m24: d.m24, m25: d.m25, change: d.chg }));
  const top = winners(items, (d) => +d.chg.toFixed(6), "max");
  const dec = items.filter((d) => d.chg < 0);
  $("#q4-answer").innerHTML = `<p><strong>${listJoin(top.map((d) => d.area))}</strong> had the largest increase, <strong>${fmt.signedPct(top[0].chg)}</strong> (${fmt.usd(top[0].m24)} in 2024 to ${fmt.usd(top[0].m25)} in 2025). ${dec.length ? `${dec.length === 1 ? "One campus area" : dec.length + " campus areas"} had a decrease: ${listJoin(dec.map((d) => `<strong>${d.area}</strong> (${fmt.signedPct(d.chg)}, ${fmt.usd(d.m24)} to ${fmt.usd(d.m25)})`))}.` : "No campus area had a decrease."}</p>`;
  $("#q4-title").textContent = "Change in median sale price, 2024 to 2025, by campus area";
  $("#q4-note").textContent = `Based on ${scopeText()} that closed in 2024 or 2025. Year comes from the sale (closing) date.`;
  chart($("#q4-chart"), (p) => {
    const narrow = isNarrow();
    return {
      height: items.length * (narrow ? 28 : 30) + 92,
      grid: { left: 8, right: 56, top: 30, bottom: 44, containLabel: true },
      xAxis: valueAxis(p, "Change in median sale price", (v) => fmt.signedPct(v, 0)),
      yAxis: categoryAxis(p, items.map((d) => short(d.area)), { inverse: true, axisLabel: { color: p.ink, fontSize: narrow ? 11 : 12 }, ...yTitle(p, "Campus area"), axisLine: { onZero: false, lineStyle: { color: p.line } } }),
      tooltip: { formatter: (x) => { const d = items[x.dataIndex]; return `<b>${d.area}</b><br>2024: ${fmt.usd(d.m24)} (${fmt.sales(d.n24)})<br>2025: ${fmt.usd(d.m25)} (${fmt.sales(d.n25)})<br>Change ${fmt.signedPct(d.chg)}`; } },
      series: [{
        type: "bar",
        barMaxWidth: 18,
        itemStyle: { borderRadius: 3 },
        emphasis: { itemStyle: { opacity: 0.8 } },
        data: items.map((d) => ({
          value: d.chg,
          itemStyle: { color: top.includes(d) ? p.accent : d.chg < 0 ? p.accent2 : p.mark },
          // Negative bars: label just right of the zero line, where the row is empty,
          // so it never runs into the campus-area name on narrow screens.
          label: { position: "right" },
        })),
        label: { show: true, formatter: (x) => fmt.signedPct(x.value), color: p.ink, fontSize: narrow ? 11 : 12 },
      }],
    };
  });
}

// ---- Q5 --------------------------------------------------------------------
function q5(rows) {
  const items = [...groupBy(rows.filter(hasDom), "area")].map(([area, rs]) => ({ area, med: median(rs.map((r) => r.dom)), n: rs.length }))
    .sort((a, b) => b.med - a.med || a.area.localeCompare(b.area));
  answers.q5 = items.map((d) => ({ name: d.area, median: d.med, n: d.n }));
  const slow = winners(items, (d) => d.med, "max");
  const fast = winners(items, (d) => d.med, "min");
  const used = sum(items.map((d) => d.n));
  $("#q5-answer").innerHTML = `<p>Slowest: <strong>${listJoin(slow.map((d) => d.area))}</strong>, with a median of <strong>${fmt.days(slow[0].med)}</strong> from listing to contract. Fastest: <strong>${listJoin(fast.map((d) => d.area))}</strong>${fast.length > 1 ? `, tied at` : ", at"} <strong>${fmt.days(fast[0].med)}</strong>.</p>`;
  $("#q5-title").textContent = "Median days on market by campus area";
  $("#q5-note").textContent = `Days on market = contract date − list date, on the ${fmt.int(used)} ${scopeText()} with both dates. Accent: slowest. Second color: fastest.`;
  chart($("#q5-chart"), (p) => hbar(p, {
    items: items.map((d) => ({ label: short(d.area), value: d.med, color: slow.includes(d) ? p.accent : fast.includes(d) ? p.accent2 : p.mark, tip: `<b>${d.area}</b><br>Median ${fmt.days(d.med)}<br>${fmt.sales(d.n)} with both dates` })),
    xName: "Median days on market",
    yName: "Campus area",
    fmt: (v) => fmt.days(v),
    axisFmt: (v) => v,
  }));
}

// ---- Q6 --------------------------------------------------------------------
function q6(rows) {
  const valid = rows.filter((r) => r.tax !== null && (!RULES.taxRule || (r.tax > 0 && r.tax < 0.1 * r.price)));
  const items = [...groupBy(valid, "area")].map(([area, rs]) => {
    const tax = sum(rs.map((r) => r.tax)), price = sum(rs.map((r) => r.price));
    return { area, tax, price, n: rs.length, burden: (tax / price) * 100 };
  }).sort((a, b) => b.burden - a.burden);
  answers.q6 = items.map((d) => ({ name: d.area, tax: d.tax, price: d.price, burden: d.burden, n: d.n }));
  const hi = winners(items, (d) => +d.burden.toFixed(8), "max");
  const lo = winners(items, (d) => +d.burden.toFixed(8), "min");
  $("#q6-answer").innerHTML = `<p>Highest tax burden: <strong>${listJoin(hi.map((d) => d.area))}</strong>, where annual property tax adds up to <strong>${fmt.pct(hi[0].burden, 2)}</strong> of total sale prices (${fmt.usd(hi[0].tax)} ÷ ${fmt.usd(hi[0].price)}). Lowest: <strong>${listJoin(lo.map((d) => d.area))}</strong> at <strong>${fmt.pct(lo[0].burden, 2)}</strong>.</p>`;
  $("#q6-title").textContent = "Total annual property tax as a percent of total sale price";
  $("#q6-note").textContent = RULES.taxRule
    ? `Uses the ${fmt.int(valid.length)} sales from $10,000 to $5,000,000 with a tax amount above $0 and below 10% of the sale price. Accent: highest. Second color: lowest.`
    : `Uses all ${fmt.int(valid.length)} sales with a tax amount. Accent: highest. Second color: lowest.`;
  chart($("#q6-chart"), (p) => lollipop(p, {
    items: items.map((d) => ({ label: short(d.area), value: d.burden, color: hi.includes(d) ? p.accent : lo.includes(d) ? p.accent2 : p.mark, tip: `<b>${d.area}</b><br>Tax ${fmt.usd(d.tax)}<br>Sale prices ${fmt.usd(d.price)}<br>${fmt.pct(d.burden, 2)} · ${fmt.sales(d.n)}` })),
    xName: "Tax as % of sale price",
    yName: "Campus area",
    fmt: (v) => fmt.pct(v, 2),
    axisFmt: (v) => v + "%",
  }));
}
