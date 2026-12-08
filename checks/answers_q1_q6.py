"""Independent answer key for Q1 to Q6.

Run from the repository root:

    python checks/answers_q1_q6.py            # cleaned rules (what the site uses)
    python checks/answers_q1_q6.py --raw      # no cleaning rules at all
    python checks/answers_q1_q6.py --md FILE  # also write the results as Markdown

It reads the SQLite copy of the dataset (data/college_town_home_sales.sqlite)
with pandas, not data/site_sales.json and not the site's JavaScript, so a
mistake in the site's code or data file can't also hide here.

Cleaned rules (same as the site's Data and methods section):
  * Price scope: sale_price from $10,000 to $5,000,000 inclusive, except Q2
    (all rows) and the "all rows" half of Q3.
  * City = city and state, e.g. "Champaign, IL". Campus area = university.
  * Days on market = contract_date - list_date in days, rows with both dates
    only, negative values excluded as errors.
  * Q6: rows with a valid price and 0 < tax_annual_amount < 10% of sale_price.
  * Year comes from sale_date. Medians, unless the question asks for a mean.

--raw applies none of these rules: every row counts, days on market keeps
any negative value, and Q6 adds up every tax amount that is not blank.
"""
import argparse
import sqlite3
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
LO, HI = 10_000, 5_000_000


def compute(raw=False):
    """Return the Q1 to Q6 tables as pandas DataFrames, keyed q1..q6."""
    con = sqlite3.connect(ROOT / "data" / "college_town_home_sales.sqlite")
    df = pd.read_sql("SELECT * FROM home_sales", con)
    con.close()
    df["city_st"] = df["city"] + ", " + df["state"]
    for c in ("list_date", "contract_date", "sale_date"):
        df[c] = pd.to_datetime(df[c])
    df["year"] = df["sale_date"].dt.year
    df["dom"] = (df["contract_date"] - df["list_date"]).dt.days
    in_scope = df["sale_price"].between(LO, HI)  # inclusive both ends
    scoped = df if raw else df[in_scope]
    out = {"df": df, "in_scope": in_scope, "scoped": scoped}

    q1 = scoped.groupby("city_st")["sale_price"].agg(["median", "count"]).sort_values("median", ascending=False)
    q1.index.name = "City"
    q1.columns = ["Median sale price", "Sales"]
    out["q1"] = q1

    q2 = df.groupby("city_st")["sale_price"].agg(["mean", "median", "count"])
    q2["gap"] = (q2["mean"] - q2["median"]) / q2["median"] * 100
    q2 = q2.sort_values("gap", ascending=False)
    q2.index.name = "City"
    q2.columns = ["Mean", "Median", "Sales", "Gap (% of median)"]
    out["q2"] = q2

    all_mean = df.groupby("city_st")["sale_price"].mean()
    sc_mean = scoped.groupby("city_st")["sale_price"].mean()
    q3 = pd.DataFrame({"Mean, all rows": all_mean, "Mean, price scope": sc_mean})
    q3["Rank, all rows"] = q3["Mean, all rows"].rank(ascending=False, method="min").astype(int)
    q3["Rank, price scope"] = q3["Mean, price scope"].rank(ascending=False, method="min").astype(int)
    q3["Change"] = q3["Rank, all rows"] - q3["Rank, price scope"]  # + = moved up
    q3 = q3.sort_values("Rank, all rows")
    q3.index.name = "City"
    out["q3"] = q3

    m = scoped[scoped["year"].isin([2024, 2025])].groupby(["university", "year"])["sale_price"].median().unstack()
    q4 = pd.DataFrame({"Median 2024": m[2024], "Median 2025": m[2025]})
    q4["Change"] = (q4["Median 2025"] - q4["Median 2024"]) / q4["Median 2024"] * 100
    q4 = q4.sort_values("Change", ascending=False)
    q4.index.name = "Campus area"
    out["q4"] = q4

    d = scoped[scoped["dom"].notna()]
    if not raw:
        d = d[d["dom"] >= 0]
    q5 = d.groupby("university")["dom"].agg(["median", "count"]).sort_values("median", ascending=False)
    q5.index.name = "Campus area"
    q5.columns = ["Median days on market", "Sales used"]
    out["q5"] = q5

    t = scoped[scoped["tax_annual_amount"].notna()]
    if not raw:
        t = t[(t["tax_annual_amount"] > 0) & (t["tax_annual_amount"] < 0.10 * t["sale_price"])]
    g = t.groupby("university").agg(tax=("tax_annual_amount", "sum"), price=("sale_price", "sum"), n=("listing_id", "count"))
    g["Tax burden"] = g["tax"] / g["price"] * 100
    q6 = g.rename(columns={"tax": "Total tax", "price": "Total sale price", "n": "Sales used"}).sort_values("Tax burden", ascending=False)
    q6.index.name = "Campus area"
    out["q6"] = q6
    return out


def ties(series, fn):
    target = fn(series)
    return ", ".join(series[series == target].index)


usd = lambda v: f"${v:,.0f}"
pct = lambda v: f"{v:.1f}%"
num = lambda v: f"{v:,.0f}" if float(v).is_integer() else f"{v:,.1f}"


def report(raw=False):
    lines = []

    def out(s=""):
        print(s)
        lines.append(s)

    def table(frame, fmt):
        cols = list(frame.columns)
        out("| " + " | ".join([frame.index.name or ""] + cols) + " |")
        out("|---" + "|---:" * len(cols) + "|")
        for idx, row in frame.iterrows():
            out("| " + " | ".join([str(idx)] + [fmt.get(c, str)(row[c]) for c in cols]) + " |")
        out()

    r = compute(raw)
    df, in_scope, scoped = r["df"], r["in_scope"], r["scoped"]
    q1, q2, q3, q4, q5, q6 = (r[k] for k in ("q1", "q2", "q3", "q4", "q5", "q6"))

    mode = "RAW (no cleaning rules)" if raw else "CLEANED (site rules)"
    out(f"# Answer key for Q1 to Q6: {mode}")
    out()
    out(f"Rows in dataset: {len(df):,}. Rows in price scope: {int(in_scope.sum()):,}. "
        f"Rows used where the price scope applies: {len(scoped):,}.")
    out()

    out("## Q1. Highest median sale price by city")
    out(f"**Answer:** {ties(q1['Median sale price'], max)} ({usd(q1['Median sale price'].max())})")
    out()
    table(q1, {"Median sale price": usd, "Sales": num})

    top = q2.index[0]
    mx = df[df["city_st"] == top]["sale_price"].max()
    out("## Q2. Mean furthest above median (all rows)")
    out(f"**Answer:** {ties(q2['Gap (% of median)'].round(6), max)} ({pct(q2['Gap (% of median)'].max())}). "
        f"Largest sale there: {usd(mx)}.")
    out()
    table(q2, {"Mean": usd, "Median": usd, "Sales": num, "Gap (% of median)": pct})

    out("## Q3. Rank by mean sale price, all rows vs price scope")
    moved = q3[q3["Change"] != 0]
    if moved.empty:
        out("**Answer:** no city changes rank.")
    else:
        out("**Answer:** " + "; ".join(
            f"{c} {'up' if r_.Change > 0 else 'down'} {abs(int(r_.Change))} ({int(r_['Rank, all rows'])} to {int(r_['Rank, price scope'])})"
            for c, r_ in moved.iterrows()))
    out()
    table(q3, {"Mean, all rows": usd, "Mean, price scope": usd, "Rank, all rows": num,
               "Rank, price scope": num, "Change": lambda v: f"{int(v):+d}"})

    dec = q4[q4["Change"] < 0]
    out("## Q4. Percent change in median sale price, 2024 to 2025")
    out(f"**Answer:** largest increase {ties(q4['Change'].round(6), max)} ({q4['Change'].max():+.1f}%). "
        f"Decreases: {', '.join(f'{i} ({v:+.1f}%)' for i, v in dec['Change'].items()) or 'none'}.")
    out()
    table(q4, {"Median 2024": usd, "Median 2025": usd, "Change": lambda v: f"{v:+.1f}%"})

    out("## Q5. Median days on market")
    out(f"**Answer:** slowest {ties(q5['Median days on market'], max)} ({num(q5['Median days on market'].max())} days); "
        f"fastest {ties(q5['Median days on market'], min)} ({num(q5['Median days on market'].min())} days). "
        f"Negative values found: {int((df['dom'] < 0).sum())}.")
    out()
    table(q5, {"Median days on market": num, "Sales used": num})

    out("## Q6. Total annual property tax as a percent of total sale price")
    out(f"**Answer:** highest {ties(q6['Tax burden'].round(6), max)} ({q6['Tax burden'].max():.2f}%); "
        f"lowest {ties(q6['Tax burden'].round(6), min)} ({q6['Tax burden'].min():.2f}%).")
    out()
    table(q6, {"Total tax": usd, "Total sale price": usd, "Sales used": num, "Tax burden": lambda v: f"{v:.2f}%"})
    return lines


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", action="store_true", help="apply no cleaning rules")
    ap.add_argument("--md", help="write a Markdown report to this file")
    args = ap.parse_args()
    lines = report(args.raw)
    if args.md:
        Path(args.md).write_text("\n".join(lines) + "\n", encoding="utf-8")
