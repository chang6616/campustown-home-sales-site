// Chart theme and helpers (ECharts). Colors come from the CSS variables in
// css/site.css, so every chart follows the light/dark theme.

/* global echarts */
const registry = new Set();

export function palette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    ink: v("--ink"),
    muted: v("--muted"),
    mark: v("--mark"),
    accent: v("--accent"),
    accent2: v("--accent2"),
    grid: v("--grid"),
    line: v("--line"),
    bg: v("--card"),
    font: v("--font-body") || "system-ui, sans-serif",
  };
}

// Register a chart: build(p) returns an ECharts option for palette p.
// Returns an object with update(), so callers can re-render with new data.
export function chart(el, build) {
  const inst = echarts.init(el, null, { renderer: "svg" });
  const c = {
    el,
    inst,
    build,
    update(newBuild) {
      if (newBuild) c.build = newBuild;
      const p = palette();
      const opt = c.build(p);
      if (opt.height) {
        el.style.height = opt.height + "px";
        delete opt.height;
        inst.resize();
      }
      inst.setOption(withBase(opt, p), true);
    },
  };
  registry.add(c);
  c.update();
  return c;
}

export function rerenderAll() {
  for (const c of registry) c.update();
}

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    for (const c of registry) {
      c.inst.resize();
      c.update();
    }
  }, 120);
});

function withBase(opt, p) {
  return {
    animationDuration: 400,
    animationDurationUpdate: 300,
    textStyle: { fontFamily: p.font, color: p.ink },
    ...opt,
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: p.bg,
      borderColor: p.line,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: p.ink, fontFamily: p.font, fontSize: 13, lineHeight: 19 },
      extraCssText: "box-shadow:none;border-radius:8px;",
      transitionDuration: 0.15,
      ...(opt.tooltip || {}),
    },
  };
}

export const isNarrow = () => window.innerWidth < 560;

// Value axis with light gridlines and formatted labels.
export function valueAxis(p, name, formatter, extra = {}) {
  return {
    type: "value",
    name,
    nameLocation: "middle",
    nameGap: 30,
    nameTextStyle: { color: p.muted, fontSize: 12, fontFamily: p.font },
    axisLabel: { color: p.muted, formatter, fontSize: 11, hideOverlap: true, fontFamily: p.font },
    splitLine: { lineStyle: { color: p.grid, type: [3, 4] } },
    axisLine: { show: false },
    axisTick: { show: false },
    ...extra,
  };
}

// Title for a vertical category axis (e.g. "City"), shown above the labels.
// Use with inverse: true, where the axis "start" is at the top.
export function yTitle(p, name) {
  return {
    name,
    nameLocation: "start",
    nameGap: 12,
    nameTextStyle: { color: p.muted, fontSize: 12, fontWeight: 600, fontFamily: p.font, align: "right" },
  };
}

export function categoryAxis(p, data, extra = {}) {
  return {
    type: "category",
    data,
    axisLabel: { color: p.ink, fontSize: 12, fontFamily: p.font },
    axisLine: { lineStyle: { color: p.line } },
    axisTick: { show: false },
    ...extra,
  };
}

// Horizontal bar chart. items: [{label, value, color?, tip?}], top to bottom.
export function hbar(p, { items, xName, yName, fmt, axisFmt, emphasis }) {
  const narrow = isNarrow();
  return {
    height: items.length * (narrow ? 26 : 28) + 92,
    grid: { left: 8, right: items.some((d) => d.text) ? (narrow ? 104 : 124) : narrow ? 64 : 84, top: 30, bottom: 44, containLabel: true },
    xAxis: valueAxis(p, xName, axisFmt || fmt),
    yAxis: categoryAxis(p, items.map((d) => d.label), { inverse: true, axisLabel: { color: p.ink, fontSize: narrow ? 11 : 12 }, ...yTitle(p, yName) }),
    tooltip: { formatter: (x) => items[x.dataIndex].tip || `${items[x.dataIndex].label}<br><b>${fmt(x.value)}</b>` },
    series: [
      {
        type: "bar",
        barMaxWidth: 18,
        itemStyle: { borderRadius: [0, 3, 3, 0] },
        data: items.map((d) => ({ value: d.value, itemStyle: { color: d.color || p.mark } })),
        label: {
          show: true,
          position: "right",
          formatter: (x) => items[x.dataIndex].text ?? fmt(x.value),
          color: p.ink,
          fontSize: narrow ? 11 : 12,
        },
        emphasis: emphasis || { itemStyle: { opacity: 0.8 } },
      },
    ],
  };
}

// Lollipop / dot chart: horizontal stem from 0 to value with a dot at the end.
export function lollipop(p, { items, xName, yName, fmt, axisFmt }) {
  const narrow = isNarrow();
  return {
    height: items.length * (narrow ? 26 : 28) + 92,
    grid: { left: 8, right: items.some((d) => d.text) ? (narrow ? 104 : 124) : narrow ? 64 : 84, top: 30, bottom: 44, containLabel: true },
    xAxis: valueAxis(p, xName, axisFmt || fmt),
    yAxis: categoryAxis(p, items.map((d) => d.label), { inverse: true, axisLabel: { color: p.ink, fontSize: narrow ? 11 : 12 }, ...yTitle(p, yName) }),
    tooltip: { formatter: (x) => items[x.dataIndex].tip || `${items[x.dataIndex].label}<br><b>${fmt(items[x.dataIndex].value)}</b>` },
    series: [
      {
        type: "bar",
        barWidth: 2,
        silent: true,
        data: items.map((d) => ({ value: d.value, itemStyle: { color: d.color || p.mark } })),
      },
      {
        type: "scatter",
        symbolSize: 11,
        emphasis: { scale: 1.3 },
        data: items.map((d, i) => ({ value: [d.value, i], itemStyle: { color: d.color || p.mark } })),
        label: { show: true, position: "right", distance: 8, formatter: (x) => items[x.dataIndex].text ?? fmt(x.value[0]), color: p.ink, fontSize: narrow ? 11 : 12 },
      },
    ],
  };
}
