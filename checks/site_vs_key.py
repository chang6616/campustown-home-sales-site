"""Compare the numbers the site computes with independent pandas answers.

Run from the repository root (needs Playwright and a Chromium browser):

    python -m http.server 8765 &          # serve the site locally
    python checks/site_vs_key.py           # cleaned rules (the site's rules)
    python checks/site_vs_key.py --raw     # for the raw first version

Q1 to Q6: every row of every table is compared with checks/answers_q1_q6.py.
Q7 to Q10: the site is opened at several settings (passed in the page
address, the way a grader would set them), and each answer is compared with
a pandas calculation written here, separately from the site's JavaScript.

Prices are compared to whole dollars and everything else to one decimal,
the rounding the assignment's answer key uses.
"""
import argparse
import asyncio
import sys
from pathlib import Path
from urllib.parse import urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent))
from answers_q1_q6 import compute, LO, HI  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--raw", action="store_true")
ap.add_argument("--url", default="http://localhost:8765/")
ap.add_argument("--chrome", default="/usr/bin/google-chrome")
args = ap.parse_args()

key = compute(args.raw)
df = key["df"]
problems = []
checked = 0


def same(a, b, digits):
    if a is None or b is None:
        return a is None and b is None
    return round(float(a) + 1e-9, digits) == round(float(b) + 1e-9, digits)


def compare(q, site_rows, frame, cols):
    """cols: list of (site field, key column, digits)."""
    global checked
    site = {r["name"]: r for r in site_rows}
    if set(site) != set(frame.index):
        problems.append(f"{q}: names differ: site {sorted(set(site) ^ set(frame.index))}")
    for name, row in frame.iterrows():
        if name not in site:
            continue
        for f, c, d in cols:
            checked += 1
            if not same(site[name][f], row[c], d):
                problems.append(f"{q} {name} {f}: site {site[name][f]} vs key {row[c]}")


# ---- independent pandas answers for Q7 to Q10 ------------------------------------
scoped = df if args.raw else df[df["sale_price"].between(LO, HI)]


def k7(beds):
    g = scoped[scoped["beds"] == beds].groupby("city_st")["sale_price"].agg(["median", "count"])
    return [{"name": i, "median": r["median"], "n": r["count"]} for i, r in g.iterrows()]


def k8(lo, hi):
    lo = lo if lo is not None else 0
    hi = hi if hi is not None else float("inf")
    if not args.raw:
        lo, hi = max(lo, LO), min(hi, HI)
    d = scoped[scoped["sale_price"].between(lo, hi) & scoped["dom"].notna()]
    if not args.raw:
        d = d[d["dom"] >= 0]
    g = d.groupby("city_st")["dom"].agg(["median", "count"])
    return [{"name": i, "median": r["median"], "n": r["count"]} for i, r in g.iterrows()]


def k9(city, year):
    d = df[(df["city_st"] == city) & (df["year"] == year)]
    return [int((d["sale_date"].dt.month == m).sum()) for m in range(1, 13)]


def k10(area, budget, beds):
    hi = budget if budget is not None else float("inf")
    if not args.raw:
        hi = min(hi, HI)
    d = scoped[(scoped["university"] == area) & (scoped["sale_price"] <= hi) & (scoped["beds"] >= beds)]
    return {"n": len(d), "median": d["miles_to_campus"].median() if len(d) else None}


SETTINGS = [
    {"q7beds": 3, "q8min": 200000, "q8max": 400000, "q9city": "Champaign, IL", "q9year": 2025,
     "q10area": "University of Illinois Urbana-Champaign", "q10budget": 400000, "q10beds": 3},
    {"q7beds": 1, "q8min": 0, "q8max": 250000, "q9city": "Davis, CA", "q9year": 2023,
     "q10area": "University of Michigan", "q10budget": 750000, "q10beds": 4},
    {"q7beds": 5, "q8min": 500000, "q8max": 99000000, "q9city": "Pittsboro, NC", "q9year": 2026,
     "q10area": "University of Georgia", "q10budget": 5000000, "q10beds": 2},
    {"q7beds": 7, "q8min": 410000, "q8max": 410000, "q9city": "Athens, GA", "q9year": 2024,
     "q10area": "The Pennsylvania State University", "q10budget": 270000, "q10beds": 1},
    {"q7beds": 12, "q8min": 4000000, "q8max": 9000000, "q9city": "Urbana, IL", "q9year": 2025,
     "q10area": "Purdue University", "q10budget": 100000, "q10beds": 6},
]


def compare_list(q, site, key_rows):
    global checked
    s = {r["name"]: r for r in site}
    k = {r["name"]: r for r in key_rows}
    if set(s) != set(k):
        problems.append(f"{q}: cities differ {sorted(set(s) ^ set(k))}")
    for n in k:
        if n in s:
            checked += 2
            if not same(s[n]["median"], k[n]["median"], 1) or s[n]["n"] != k[n]["n"]:
                problems.append(f"{q} {n}: site {s[n]} vs key {k[n]}")


async def main():
    global checked
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=args.chrome)
        page = await browser.new_page()
        await page.goto(args.url)
        await page.wait_for_function("window.__answers && window.__answers.q6")
        a = await page.evaluate("window.__answers")
        compare("Q1", a["q1"], key["q1"], [("median", "Median sale price", 0), ("n", "Sales", 0)])
        compare("Q2", a["q2"], key["q2"], [("mean", "Mean", 0), ("median", "Median", 0), ("gap", "Gap (% of median)", 1)])
        compare("Q3", a["q3"], key["q3"], [("meanAll", "Mean, all rows", 0), ("meanScope", "Mean, price scope", 0),
                                          ("rankAll", "Rank, all rows", 0), ("rankScope", "Rank, price scope", 0), ("change", "Change", 0)])
        compare("Q4", a["q4"], key["q4"], [("m24", "Median 2024", 0), ("m25", "Median 2025", 0), ("change", "Change", 1)])
        compare("Q5", a["q5"], key["q5"], [("median", "Median days on market", 1), ("n", "Sales used", 0)])
        compare("Q6", a["q6"], key["q6"], [("tax", "Total tax", 0), ("price", "Total sale price", 0), ("burden", "Tax burden", 2), ("n", "Sales used", 0)])

        for s in SETTINGS:
            await page.goto(args.url + "?" + urlencode(s))
            await page.wait_for_function("window.__live && window.__live.q10")
            lv = await page.evaluate("window.__live")
            compare_list(f"Q7 beds={s['q7beds']}", lv["q7"], k7(s["q7beds"]))
            compare_list(f"Q8 {s['q8min']}-{s['q8max']}", lv["q8"], k8(s["q8min"], s["q8max"]))
            k = k9(s["q9city"], s["q9year"])
            checked += 12
            if lv["q9"] != k:
                problems.append(f"Q9 {s['q9city']} {s['q9year']}: site {lv['q9']} vs key {k}")
            k = k10(s["q10area"], s["q10budget"], s["q10beds"])
            checked += 2
            if lv["q10"]["n"] != k["n"] or not same(lv["q10"]["median"], k["median"], 2):
                problems.append(f"Q10 {s['q10area']} {s['q10budget']} {s['q10beds']}: site {lv['q10']} vs key {k}")
        await browser.close()


asyncio.run(main())
print(f"{'RAW' if args.raw else 'CLEANED'}: {checked} values checked, {len(problems)} differences.")
for p_ in problems:
    print("  " + p_)
sys.exit(1 if problems else 0)
