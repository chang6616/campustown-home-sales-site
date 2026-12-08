"""Write data/site_sales.json, a slim copy of the dataset for the website.

Run from the repository root:

    python scripts/make_site_data.py

Reads data/college_town_home_sales.csv (never edits it) and keeps only the
columns the site uses. Values are copied as they are: no rows are dropped and
no cleaning rules are applied here, so the site itself applies (and states)
every rule. Blanks stay blank (null), never 0.

The file is "columnar" to keep it small: each key holds one array with one
value per sale, in the same row order. City and campus area are stored as an
index into a lookup list.
"""
import json
import math
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "college_town_home_sales.csv"
OUT = ROOT / "data" / "site_sales.json"

df = pd.read_csv(
    SRC,
    dtype={"zipcode": str, "county_fips": str, "parcel_number": str,
           "list_date": str, "contract_date": str, "sale_date": str},
    keep_default_na=True,
)

# City means city and state together, e.g. "Champaign, IL".
df["city_state"] = df["city"] + ", " + df["state"]
cities = sorted(df["city_state"].unique())
areas = sorted(df["university"].unique())


def clean(v):
    """Turn pandas missing values into JSON null; keep ints as ints."""
    if v is None:
        return None
    if isinstance(v, float):
        if math.isnan(v):
            return None
        return int(v) if v.is_integer() else round(v, 4)
    return v


def col(name):
    return [clean(v) for v in df[name].tolist()]


out = {
    "source": "data/college_town_home_sales.csv (College-town home sales dataset, version 1.0)",
    "rows": len(df),
    "cities": cities,
    "areas": areas,
    "columns": {
        "id": df["listing_id"].tolist(),
        "city": [cities.index(c) for c in df["city_state"]],
        "area": [areas.index(a) for a in df["university"]],
        "lat": col("latitude"),
        "lon": col("longitude"),
        "miles": col("miles_to_campus"),
        "list": col("list_date"),
        "contract": col("contract_date"),
        "sale": col("sale_date"),
        "price": col("sale_price"),
        "beds": col("beds"),
        "sqft": col("living_area_sqft"),
        "tax": col("tax_annual_amount"),
        "garage": col("has_garage"),
        "basement": col("has_basement"),
        "fireplace": col("has_fireplace"),
    },
}

OUT.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print(f"Wrote {OUT.relative_to(ROOT)}: {len(df):,} rows, {OUT.stat().st_size / 1e6:.1f} MB")
