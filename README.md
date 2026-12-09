# What homes cost near 11 college campuses

A one-page data site built from the College-town home sales dataset: 35,442 home sales near 11 university campuses, in 18 cities and towns across 11 states, 2023 to early 2026.

**Live site: https://chang6616.github.io/campustown-home-sales-site/**

## What this site is for

It answers ten business questions about college-town housing, for anyone comparing places to buy near a campus, or anyone curious how these markets differ:

- **Q1 to Q6, on the full dataset:** which city has the highest median price, where a few extreme sales distort the mean, how a price rule changes city rankings, how prices changed from 2024 to 2025, where homes sell slowest and fastest, and where the property tax burden is highest.
- **Q7 to Q10, with your own settings:** the cheapest city for a given number of bedrooms, the fastest-selling city in a price range, sales by month for any city and year, and how far from campus you can buy on a given budget.

Around the questions, the site has filters for area, year, bedrooms, price, distance to campus and home features (fireplace, basement, garage). It also has a map that filters the page, a side-by-side comparison of any two areas, a sortable results table, and light and dark modes. Filter settings are saved in the page address, so a copied link opens the same view. Each answer has a written result and a chart, and every number is computed in the browser from the data.

## Preview it on your own computer

From the repository folder, start a local web server:

```bash
python -m http.server 8000
```

Then open http://localhost:8000/. Opening `index.html` straight from the file won't load the data.

## How it is built

| Path | What it is |
|---|---|
| `index.html`, `css/site.css`, `js/` | The site: plain HTML, CSS and JavaScript, no build step |
| `js/util.js` | Data loading, the data rules (`RULES`), medians and number formatting |
| `js/fixed.js`, `js/live.js` | Q1 to Q6 and Q7 to Q10 |
| `js/explore.js`, `js/insights.js` | Map, comparison and table; Insights and the counts in Data and methods |
| `lib/` | ECharts 6.1.0 (charts) and Leaflet 1.9.4 (map), saved in the repository so the site does not depend on a CDN |
| `data/site_sales.json` | Slim copy of the dataset that the site loads (3.7 MB, every row, only the columns the site needs) |
| `scripts/make_site_data.py` | Makes `data/site_sales.json` from `data/college_town_home_sales.csv`. Run `python scripts/make_site_data.py` from the repository folder |
| `scripts/bump_version.py` | Stamps one cache-busting version (`?v=...`) on every CSS, JS, font and data URL, so visitors get the new files after an update. Run `python scripts/bump_version.py` before committing a change to the site |
| `checks/` | Independent checks of the site's numbers (see below) |
| `data/college_town_home_sales.*` | The dataset in five formats, never edited |

The background map comes from Esri's free Light Gray Canvas tiles, with OpenStreetMap tiles as an automatic backup; neither needs an API key. The font (IBM Plex Sans, SIL Open Font License) and the libraries are open source and saved in the repository.

## Data notes

The full rules are in the site's **Data and methods** section. In short:

- **Price scope:** sale prices from $10,000 to $5,000,000, inclusive (35,371 of 35,442 sales). The exceptions are Q2 and the "all rows" half of Q3, which use all rows, and Q9, which uses all rows with a sale date. Ranges include their end values.
- **Days on market** = `contract_date` − `list_date`, only on rows with both dates (28,042). A blank is never zero. Negative values would be excluded as errors; there are none.
- **Q6 tax burden:** total tax ÷ total sale price, using rows with a valid price and a tax amount above $0 and below 10% of the price. This removes a $1,000,000,000 tax bill that would otherwise make the University of Virginia's burden 46.91%.
- **Missing values stay missing.** Fireplace, basement and garage filters offer Any, Yes, No and Unknown. `has_garage` has no blanks, so "not reported" may have been recorded as 0.
- **Other problems:** price per square foot skips 127 homes with 0 living area. `home_type` is not used. `listing_id` is the key, and rows are never deduplicated by address.
- **Before and after:** `checks/before_cleaning.md` holds Q1 to Q6 on the raw data and `checks/after_cleaning.md` holds them with the rules. The Insights section (P1) explains the price problem with numbers.

## How we checked our numbers

Every check computes its number without the site's code.

| Number on the site | Where it appears | How we checked it | Result |
|---|---|---|---|
| All Q1 to Q6 tables (e.g. Davis, CA $889,000; Athens, GA 32.8%; Illinois +7.6%; Georgia 27 days; Illinois 1.93% tax) | Q1 to Q6 | `python checks/answers_q1_q6.py`: pandas on the SQLite copy of the data | Same answers |
| Every value behind Q1 to Q10 (619 values; Q7 to Q10 at five settings, including edge cases such as a $410,000 to $410,000 range and a $99,000,000 maximum) | Q1 to Q10 | `python checks/site_vs_key.py` opens the site in a headless browser and compares with pandas (serve the site on port 8765 first) | 0 differences |
| The same check on the raw first version (623 values) | Commit "Map filter, side-by-side comparison and sortable table" | `python checks/site_vs_key.py --raw` | 0 differences |
| Median sale price for every city on all sales of $10,000 or more | Part 1 page | `python checks/median_price_by_city.py` | All 18 match |

## Tools we used

- **Coding agent:** Claude Opus 5.5, through Claude Code on the web, for Part 2. Every session is logged in `AGENT_LOG.md`.
- **Libraries:** ECharts and Leaflet in the site; pandas and Playwright for the checks.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
