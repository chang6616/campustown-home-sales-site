// Insights (P1) and the counts quoted in Data and methods, computed from the data.
import { PRICE_LO, PRICE_HI, inScope, hasDom, median, mean, groupBy, fmt, $ } from "./util.js?v=20261211a";
import { chart, valueAxis, categoryAxis, yTitle, isNarrow } from "./charts.js?v=20261211a";

export function init(data) {
  const all = data.rows;
  const kept = all.filter(inScope);
  p1(all, kept);
  methods(all, kept);
}

function p1(all, kept) {
  const low = all.filter((r) => r.price < PRICE_LO);
  const high = all.filter((r) => r.price > PRICE_HI);
  const zero = all.filter((r) => r.price === 0).length;
  const maxPrice = Math.max(...all.map((r) => r.price));
  const meanAll = mean(all.map((r) => r.price)), meanKept = mean(kept.map((r) => r.price));
  const medAll = median(all.map((r) => r.price)), medKept = median(kept.map((r) => r.price));
  const keptBy = groupBy(kept, "city");
  const cities = [...groupBy(all, "city")].map(([city, rs]) => {
    const ks = keptBy.get(city) || [];
    const ma = mean(rs.map((r) => r.price)), mk = mean(ks.map((r) => r.price));
    const da = median(rs.map((r) => r.price)), dk = median(ks.map((r) => r.price));
    return { city, dropped: rs.length - ks.length, ma, mk, da, dk, meanChg: ((mk - ma) / ma) * 100, medChg: ((dk - da) / da) * 100 };
  }).filter((d) => d.dropped > 0).sort((a, b) => a.meanChg - b.meanChg);
  const worst = cities[0];
  // Rank of each city's mean, before and after (rank 1 = highest).
  const rankOf = (key) => {
    const means = [...groupBy(key === "all" ? all : kept, "city")].map(([c, rs]) => [c, mean(rs.map((r) => r.price))]).sort((a, b) => b[1] - a[1]);
    return new Map(means.map(([c], i) => [c, i + 1]));
  };
  const rAll = rankOf("all"), rKept = rankOf("kept");
  const places = rKept.get(worst.city) - rAll.get(worst.city);
  // The Q6 tax outlier: burden before and after the tax rule, for the area it hits.
  const burden = (rows) => { const t = rows.reduce((a, r) => a + r.tax, 0), pr = rows.reduce((a, r) => a + r.price, 0); return (t / pr) * 100; };
  const taxArea = [...groupBy(all.filter((r) => r.tax !== null), "area")].map(([area, rs]) => ({ area, raw: burden(rs) })).sort((a, b) => b.raw - a.raw)[0];
  const taxClean = burden(kept.filter((r) => r.area === taxArea.area && r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price));
  const maxTax = Math.max(...all.map((r) => r.tax ?? 0));
  const maxMed = cities.reduce((m, d) => (Math.abs(d.dk - d.da) > Math.abs(m.dk - m.da) ? d : m), cities[0]);
  const rise = cities.filter((d) => d.meanChg > 0).sort((a, b) => b.meanChg - a.meanChg)[0];

  $("#p1-text").innerHTML = `
    <p><strong>The problem.</strong> The data sheet warns that some prices are impossible. I found ${fmt.int(low.length)} sales under $10,000 (${zero === 1 ? "one of them at $0" : `${zero} at $0`}) and ${fmt.int(high.length)} over $5,000,000, up to ${fmt.usd(maxPrice)}. That is only ${fmt.int(low.length + high.length)} of ${fmt.int(all.length)} rows (${fmt.pct(((low.length + high.length) / all.length) * 100)}).</p>
    <p><strong>How I handled it.</strong> I kept a price scope of $10,000 to $5,000,000, inclusive, for every question except Q2 and the "all rows" half of Q3, which ask for all rows. I did not try to guess which high prices are real luxury homes: the scope is a stated rule, applied the same way everywhere, not a claim that every other price is wrong.</p>
    <p><strong>What it changed.</strong> Medians barely move. The overall median is ${fmt.usd(medAll)} before and ${fmt.usd(medKept)} after, and no city's median moves more than ${fmt.usd(Math.abs(maxMed.dk - maxMed.da))} (${maxMed.city}). Means move much more, because a single extreme sale shifts a sum. The overall mean falls from ${fmt.usd(meanAll)} to ${fmt.usd(meanKept)} (${fmt.signedPct(((meanKept - meanAll) / meanAll) * 100)}). ${worst.city}'s mean falls ${fmt.pct(Math.abs(worst.meanChg))}, from ${fmt.usd(worst.ma)} to ${fmt.usd(worst.mk)}, ${places > 0 ? `enough to drop it ${places === 1 ? "one place" : places + " places"} in the Q3 ranking (from ${rAll.get(worst.city)} to ${rKept.get(worst.city)}).` : ""} The rule cuts in both directions: ${rise ? `${rise.city}'s mean rises ${fmt.pct(rise.meanChg)}, because the rule also removes sales under $10,000 that were pulling it down.` : ""}</p>
    <p><strong>Takeaway.</strong> For prices, the median is the safer summary here, and any mean or total needs a stated rule. The same lesson shows up in Q6: without the tax rule, one tax bill of ${fmt.usd(maxTax)} makes ${taxArea.area}'s tax burden ${fmt.pct(taxArea.raw, 2)} instead of ${fmt.pct(taxClean, 2)} (see <code>checks/before_cleaning.md</code>).</p>`;

  $("#p1-table").innerHTML = `
    <caption>Mean and median sale price before and after the price rule</caption>
    <thead><tr><th scope="col">City</th><th scope="col" class="num">Rows removed</th><th scope="col" class="num">Mean before</th><th scope="col" class="num">Mean after</th><th scope="col" class="num">Change</th><th scope="col" class="num">Median before</th><th scope="col" class="num">Median after</th></tr></thead>
    <tbody>${[...cities.map((d) => [d.city, d.dropped, d.ma, d.mk, d.meanChg, d.da, d.dk, ""]),
      ["All cities", all.length - kept.length, meanAll, meanKept, ((meanKept - meanAll) / meanAll) * 100, medAll, medKept, "total"]]
      .map(([c, n, ma, mk, chg, da, dk, cls]) => `<tr class="${cls}"><td>${c}</td><td class="num" data-label="Rows removed">${fmt.int(n)}</td><td class="num" data-label="Mean before">${fmt.usd(ma)}</td><td class="num" data-label="Mean after">${fmt.usd(mk)}</td><td class="num" data-label="Change in mean">${fmt.signedPct(chg)}</td><td class="num" data-label="Median before">${fmt.usd(da)}</td><td class="num" data-label="Median after">${fmt.usd(dk)}</td></tr>`).join("")}</tbody>`;

  // Exactly 0 reads "no change"; tiny changes keep two decimals so they don't round to 0.
  const small = (v) => (v === 0 ? "no change" : fmt.signedPct(v, Math.abs(v) < 0.1 ? 2 : 1));
  chart($("#p1-chart"), (p) => {
    const narrow = isNarrow();
    return {
      height: cities.length * 40 + 90,
      legend: { top: 0, right: 0, itemWidth: 12, itemHeight: 12, textStyle: { color: p.ink, fontSize: 12 }, data: ["Change in mean", "Change in median"] },
      grid: { left: 8, right: 56, top: 48, bottom: 44, containLabel: true },
      xAxis: valueAxis(p, "Change after the price rule", (v) => fmt.signedPct(v, 0)),
      yAxis: categoryAxis(p, cities.map((d) => d.city), { inverse: true, axisLabel: { color: p.ink, fontSize: narrow ? 11 : 12 }, ...yTitle(p, "City"), axisLine: { onZero: false, lineStyle: { color: p.line } } }),
      tooltip: { formatter: (x) => { const d = cities[x.dataIndex]; return `<b>${d.city}</b><br>${d.dropped} rows removed<br>Mean ${fmt.usd(d.ma)} → ${fmt.usd(d.mk)} (${fmt.signedPct(d.meanChg)})<br>Median ${fmt.usd(d.da)} → ${fmt.usd(d.dk)} (${fmt.signedPct(d.medChg)})`; } },
      series: [
        { name: "Change in mean", type: "bar", barMaxWidth: 12, itemStyle: { color: p.accent2, borderRadius: 2 }, data: cities.map((d) => ({ value: d.meanChg, label: { position: "right" } })), label: { show: true, formatter: (x) => small(x.value), color: p.ink, fontSize: 11 } },
        { name: "Change in median", type: "bar", barMaxWidth: 12, itemStyle: { color: p.mark, borderRadius: 2 }, data: cities.map((d) => ({ value: d.medChg, label: { position: "right" } })), label: { show: true, formatter: (x) => small(x.value), color: p.muted, fontSize: 11 } },
      ],
    };
  });
}

// Fill the counts quoted in Data and methods.
function methods(all, kept) {
  const dom = all.filter((r) => r.dom !== null);
  const set = (k, v) => { for (const el of document.querySelectorAll(`[data-count="${k}"]`)) el.textContent = v; };
  set("rows", fmt.int(all.length));
  set("kept", fmt.int(kept.length));
  set("low", fmt.int(all.filter((r) => r.price < PRICE_LO).length));
  set("high", fmt.int(all.filter((r) => r.price > PRICE_HI).length));
  set("dom", fmt.int(dom.length));
  set("domneg", fmt.int(dom.filter((r) => r.dom < 0).length));
  set("domkept", fmt.int(kept.filter(hasDom).length));
  set("sqft0", fmt.int(all.filter((r) => r.sqft === 0).length));
  set("fpblank", fmt.int(all.filter((r) => r.fireplace === null).length));
  set("bsblank", fmt.int(all.filter((r) => r.basement === null).length));
  set("grblank", fmt.int(all.filter((r) => r.garage === null).length));
  set("taxkept", fmt.int(kept.filter((r) => r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price).length));
}
