# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-09: First page, median sale price by city

- **Asked:** "Finish the professor's requirement first." (do the course's example task: replace the placeholder index.html with median sale price per city from data/college_town_home_sales.csv, leaving out sales under $10,000 and stating the rule).
- **Agent produced:** A new `index.html` that loads the CSV in the browser, drops sales under $10,000, and shows a table of each city's sales count and median price, rounded to whole dollars. Also `checks/median_price_by_city.py`, a separate check using the SQLite file.
- **Checked or changed:** The first version loaded a CSV library (Papa Parse) from a CDN, and the page got stuck on "Loading data…" when the CDN could not be reached. The agent replaced it with a small built-in CSV parser so the page has no outside dependency. Then all 18 medians on the page matched the check script. Pittsboro's raw median is $876,985.50, so the page rounds it to $876,986.

## 2026-12-07: Part 2, step 1: slim data file and independent answer key

- **Asked:** "I approve the plan with the changes below. Please treat this message as the full spec for Part 2." The spec includes: "scripts/make_site_data.py writes a slim data/site_sales.json with only the needed columns. Never edit the five dataset files in data/." and "checks/answers_q1_q6.py computes Q1–Q6 in pandas as an independent answer key."
- **Agent produced:** `scripts/make_site_data.py`, which writes `data/site_sales.json` (35,442 rows, 16 columns, 3.7 MB, blanks kept as null, no rows dropped). `checks/answers_q1_q6.py`, which reads the SQLite copy of the data, not the JSON or the site's code, and prints Q1 to Q6 with the cleaned rules, or with `--raw` for no rules at all.
- **Checked or changed:** Raw and cleaned answer keys both run. The first run crashed on Q3 because pandas turned the rank-change column into decimals inside the table loop; fixed by converting to whole numbers before formatting. Spot checks against the data sheet: city medians match its table (Davis $889,000; Champaign $240,000 on all rows of $1,000 or more), and days on market has 28,042 usable rows with 0 negative values.

## 2026-12-07: Part 2, step 2: page shell, filter bar, key numbers (raw data)

- **Asked:** (same spec) "A sticky filter bar ... campus area or city, year, bedrooms, price min and max, a distance-to-campus slider synced with number inputs, and three home-feature filters side by side: fireplace, basement and garage, each with Any/Yes/No/Unknown." and "First working version: compute everything from the raw data with no cleaning rules."
- **Agent produced:** A new `index.html` with `css/site.css` and `js/` modules. It has ECharts 6.1.0 and Leaflet 1.9.4 saved in `lib/`, a loading message, a sticky filter bar, a light/dark toggle, filters saved in the page address, a copy-link button, and four key numbers that update with the filters. All data rules live in one `RULES` object in `js/util.js`, switched off for now, so the page shows raw numbers.
- **Checked or changed:** Opened the page in a headless browser: 35,442 sales, median $410,000 and 28,042 sales with both dates all match the data sheet.

## 2026-12-07: Part 2, step 3: Q1 to Q6 on the raw data, and checks/before_cleaning.md

- **Asked:** (same spec) "First working version: compute everything from the raw data with no cleaning rules (no price scope, no tax rule, no exclusions). Commit it on part2 only, and save the raw numbers for Q1–Q6 to checks/before_cleaning.md."
- **Agent produced:** `js/fixed.js` with Q1 to Q6. Each has a written answer computed in the browser and its chart: sorted bar (Q1), dumbbell (Q2), slope (Q3), diverging bar (Q4), sorted bar (Q5) and lollipop (Q6). Answers mark the accent color and report every tied area. The section is labeled "Full dataset — filters don't apply". `checks/before_cleaning.md` holds the raw answer key.
- **Checked or changed:** Compared all six written answers with `python checks/answers_q1_q6.py --raw`: all match. The raw data shows the problems: Q6 says the University of Virginia's tax burden is 46.91%, because of one $1,000,000,000 tax bill, and Q3 shows no rank changes because both halves use the same rows. A note read "35,442 all sales"; reworded to "sales (no price rule)".

## 2026-12-07: Part 2, step 4: Q7 to Q10 with their own inputs (raw data)

- **Asked:** (same spec) "Q7–Q10 each get their own controls inside their section. Q8 and Q10 use number inputs so visitors can type any amount. The chart and the written answer both update live." and "If a city has 0 sales for the chosen settings, show '0 sales' (or leave it out with a note), never NaN or a blank chart."
- **Agent produced:** `js/live.js`. Q7 is a bar chart with price and sale count labels. Q8 is a lollipop chart with days and sale count labels. Q9 is a 12-month column chart with the counts also written out. Q10 is a histogram of miles to campus in half-mile bins, with a dashed median line. Each question's inputs are saved in the page address. Cities with 0 sales are named in a note under the chart. When nothing matches, or an input is invalid, a message replaces the chart.
- **Checked or changed:** Caught in review: when cities tied (Q8 at $200,000 to $400,000: Champaign, Madison and Savoy all at 6 days), the answer gave only the first city's sale count. It now gives each tied city's count. Q9 (Champaign, 2025): 717 sales, June highest at 86.

## 2026-12-07: Part 2, step 5: map filter, side-by-side comparison, sortable table

- **Asked:** (same spec) "Key numbers that update with the filters, a map that filters the page, a two-area comparison, a sortable table with icon sort headers, filters saved in the URL..."
- **Agent produced:** `js/explore.js`. A Leaflet map with one circle per campus area, placed at the median latitude and longitude of its sales and sized by matching sales; clicking a circle sets the Area filter, zooms in and shows that area's sales as dots. A two-area comparison (campus areas or cities) of sales, median price, price per sq ft, days on market and miles to campus. A results table by city or by campus area that sorts when a heading is clicked.
- **Checked or changed:** Mistake caught in testing: the map threw "Invalid LatLng (NaN, NaN)" errors and the comparison and table never appeared, because the map was created while the page was still hidden (zero size). Fixed by showing the page before the sections start. I also removed accent coloring of the "higher" number in the comparison, because a higher days-on-market is not better. Garage = Unknown shows the empty-filter message, as expected.

## 2026-12-07: Part 2, step 6: apply the data rules, and checks/after_cleaning.md

- **Asked:** (same spec) "In a separate, later commit, apply the data rules above and save the cleaned numbers to checks/after_cleaning.md." and "Before each commit, check the site's Q1–Q6 numbers against checks/answers_q1_q6.py."
- **Agent produced:** Switched on all four rules in `js/util.js`: price scope $10,000 to $5,000,000 inclusive, no negative days on market, the Q6 tax rule, and no $/sq ft on 0 sq ft. Wrote `checks/after_cleaning.md` with a before/after table. Added `checks/site_vs_key.py`, which opens the site in a headless browser and compares every Q1 to Q6 value with `answers_q1_q6.py`, and Q7 to Q10 at five settings with its own pandas code. `answers_q1_q6.py` now has a `compute()` function the check can import, with the same output as before.
- **Checked or changed:** `python checks/site_vs_key.py --raw` gave 623 values and 0 differences before the switch; `python checks/site_vs_key.py` gave 619 values and 0 differences after. The biggest change is Q6: the University of Virginia drops from 46.91% to 0.77% once the $1,000,000,000 tax bill is excluded, and Illinois (1.93%) becomes the highest. The Q3 answer said Madison's mean went "$477,144 → $477,144"; reworded to "mean unchanged", since Madison moves up only because Athens falls below it.

## 2026-12-07: Part 2, step 7: Insights (P1), Data and methods, README

- **Asked:** (same spec) "Insights (P1 and P2) and a Data and Methods section that states every rule above. Leave P2 as a placeholder, because I'll write it from my own experience."
- **Agent produced:** `js/insights.js` and two new sections. P1 is on data-sheet problem #3, impossible prices; the text quotes only numbers computed from the data, with a chart and a table of each city's mean and median before and after the price rule. P2 is a placeholder for me to write. Data and methods states every rule, with the counts filled in from the data, and cites the dataset. The README is rewritten for visitors: what the site answers, the live link, how it is built, data notes, how we checked the numbers, and the tools used.
- **Checked or changed:** The first P1 draft hand-typed three numbers ("about 47%", "0.77%" and "two places"), which breaks the AGENTS.md rule "Never invent or estimate numbers". All three are now computed in the page (46.91%, 0.77%, 9 → 11). `checks/site_vs_key.py`: 619 values, 0 differences.

## 2026-12-07: Design round 1: typography and spacing

- **Asked:** (same spec) "After the first fully working version, make at least three separate design-round commits: 1. Typography and spacing." and "one open-source font across the site and charts."
- **Agent produced:** IBM Plex Sans (SIL Open Font License) saved in `fonts/`, used by the page and the charts, which redraw once the font has loaded. A type scale and a spacing scale in CSS variables. A larger, tighter headline, section kickers ("Questions 1 to 6"), a section-link menu under the intro, question numbers as small outlined labels, key numbers in the accent color, and more room between sections and questions.
- **Checked or changed:** `checks/site_vs_key.py`: 619 values, 0 differences. Screenshots at 1280 px: no overlaps or cut-off labels.

## 2026-12-07: Design round 2: chart polish and themed tooltips

- **Asked:** (same spec) "2. Chart polish, and tooltips that match the theme." and "No chart borders or shadows, light or no gridlines ... Every chart needs formatted numbers, no clipped labels, and a dark-mode version."
- **Agent produced:** Tooltips use the card color, a thin border in the theme's line color, rounded corners, no shadow, and the site font. Gridlines are now light and dotted, axis labels use the site font, bars have slightly rounded ends, and hovering a bar dims it a little. The map's tooltips, zoom buttons and attribution follow light and dark mode. In the P1 chart, an exact 0 now reads "no change", and very small changes keep two decimals (Champaign's mean, +0.04%, showed as "+0.0%").
- **Checked or changed:** `checks/site_vs_key.py`: 619 values, 0 differences. Checked full-page screenshots in light and dark mode.

## 2026-12-07: Design round 3: mobile layout, focus states and sort icons

- **Asked:** (same spec) "3. Mobile layout, focus states and sort icons." and "A sticky filter bar that stays visible while scrolling and collapses to a 'Filters' button on phones."
- **Agent produced:** On phones the filter bar collapses to a "Filters" button with a count of active filters, and opens as a two-column panel. The results table and the P1 table become stacked cards on phones, so nothing scrolls sideways. Q7 to Q10 inputs and the comparison fit the phone width. The results table's sort headers use SVG chevron icons: both chevrons gray when unsorted, one accent chevron for the sort direction, plus an accent underline and `aria-sort`. Selects are restyled with a chevron that follows the theme, and every button, input, select and link shows an accent focus ring when reached by keyboard and a hover state.
- **Checked or changed:** The first phone check found the P1 table still scrolling sideways inside its box, and the stacked P1 cards pushed the city name to the right; both fixed. Page width at 390 px is exactly 390 (no sideways scroll), and 768 px also fits. Sorting by median sale price twice gives ascending order with the right icon. `checks/site_vs_key.py`: 619 values, 0 differences.

## 2026-12-08: Fix the background map, and make the page light by default

- **Asked:** "The map can't show. Please use another server or source to replace it and change the whole web page to a light color, not dark."
- **Agent produced:** Replaced the CARTO map tiles with Esri's Light Gray Canvas tiles, and OpenStreetMap's own tiles as an automatic backup if Esri fails to load. Neither needs an API key. The page now opens in light mode for every visitor, even when the computer is set to dark mode; dark mode only appears after clicking the toggle, and that choice is remembered in the browser. In dark mode the map is shown with inverted colors. README updated.
- **Checked or changed:** Agent mistake: yesterday the agent reported that the map worked, but its test sandbox could not reach any map server, so it never saw a real tile. On the live site CARTO's tiles showed "API KEY REQUIRED". This time it opened an Esri tile and an OpenStreetMap tile in my browser first: both loaded with no watermark. In the sandbox, where Esri can't be reached, the map switched to OpenStreetMap on its own. With the computer set to dark, the page opened light. `checks/site_vs_key.py`: 619 values, 0 differences.

## 2026-12-08: Add my P2 insight

- **Asked:** "Also, here is my P2 insight insert it in the right place: Building this site with a coding agent felt very different from analyzing data in a Jupyter notebook. ..." (full text pasted in the session)
- **Agent produced:** Replaced the P2 placeholder in the Insights section with my text, unchanged, in four paragraphs.
- **Checked or changed:** Checked that the P2 section shows my text and that no placeholder text is left on the page.

## 2026-12-08: Map circles colored by median sale price, with a legend

- **Asked:** "Small design change for the map: color the campus-area circles by median sale price (for the current filters), using light-to-dark shades of our existing accent color (sequential scale, no new hues). Add a small legend for the scale. Keep the selected area clearly marked (e.g. a thicker outline), and make sure the colors are readable in both light and dark mode."
- **Agent produced:** Each campus-area circle is filled with a shade of the accent teal, from light (lowest median price) to dark (highest), using the median of the sales that match the filters, so the colors change with the filters. In dark mode the scale runs from dim to bright, so high prices still stand out on the dark map. Every circle has a thin gray outline so pale circles stay visible, and the selected area gets a thick outline in the text color (near-black in light mode, near-white in dark mode). A small legend in the map's corner shows the color bar with the lowest and highest median, plus keys for "Selected area" and "Size = number of sales"; when nothing matches, it says so. The note under the map explains the shading.
- **Checked or changed:** Screenshots in light mode, dark mode and with Illinois selected. Two problems found and fixed: the note said "darker = higher", which is backwards in dark mode, so it now points to the legend; and the sale dots of a selected area were drawn near-black and buried the selected circle, so they are now light gray. Legend values checked: $245,000 to $889,000 with no filters; $467,000 to $1,400,000 with 5+ bedrooms. `checks/site_vs_key.py`: 619 values, 0 differences.

## 2026-12-08: Cache-busting version numbers on CSS, JS and data files

- **Asked:** "Also add cache-busting version numbers to the JS/CSS/data files if you haven't yet. Log every change to now in AGENT_LOG.md and open a PR into main."
- **Agent produced:** `scripts/bump_version.py`, which adds the same `?v=<version>` to every file URL the page loads: the CSS, the five script and stylesheet tags in `index.html`, every import between the JavaScript modules, the data file fetch, and the font files. The current version is `20261208a`. The README says to run the script before committing a change to the site.
- **Checked or changed:** The JavaScript modules also load each other, and a browser treats `util.js?v=1` and `util.js` as two different files. A partly versioned site could load a module twice, with two separate copies of the filter settings, so the script rewrites every reference at once. A headless browser test found no file without a version, no file loaded twice and no errors. `checks/site_vs_key.py`: 619 values, 0 differences.

## 2026-12-11: Requirements check, and axis titles on every chart

- **Asked:** "Could you help me check whether my website meets all the professor's requirements?" Then, after the check: "please help me add on" (the optional axis-title polish it suggested).
- **Agent produced:** A check of the live site and the repository against every item in Parts 1 to 5. On the live site it found the map loading all 18 Esri tiles, clicking Davis filtering the page to 941 sales, dark mode readable, and no leftover placeholder text. On GitHub it found the repository public, the site URL in About, and 22 commits. The one gap: vertical category axes had no axis title. It then added "City" or "Campus area" titles above the names on the Q1, Q2, Q4 to Q8 and P1 charts, and labeled the Q3 slope chart's columns "Rank: all rows" and "Rank: $10K–$5M". Cache version is now `20261211a`.
- **Checked or changed:** The first screenshots showed the new title in the middle of the Q4 and P1 charts (at the zero line), because those charts have negative bars. Phone screenshots also showed an older problem: Q4's "−4.6%" overlapped "UNC Chapel Hill", and P1's "−7.3%" overlapped "Athens, GA". Fixed by moving the axis to the left edge and putting negative-bar labels just right of the zero line. Re-checked at 1280 px and 390 px: no overlaps and no sideways scrolling. `checks/site_vs_key.py`: 619 values, 0 differences.
