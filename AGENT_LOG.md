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

## 2026-12-07: Part 2 kickoff, requirements and plan

- **Asked:** "For Part 2, please: 1. Connect to my repo above. 2. Read AGENTS.md and docs/data_description_sheet.md in the repo before any analysis. 3. Open the Part 2 assignment on Canvas in the built-in browser (I'm already signed in) and summarize the requirements: questions Q1–Q10, P1/P2 insights, design rounds, filters, and the due date. https://canvas.illinois.edu/courses/74173/assignments/1805936 4. Then propose a plan (tech stack, page structure, a chart for each question) before writing code. Please reply in English, and log each agent session in AGENT_LOG.md."
- **Agent produced:** Connected the repository and read AGENTS.md and the data description sheet. Opened the Canvas page in the built-in browser, but it stopped at the Illinois Microsoft sign-in (password step), so the agent did not read Canvas. It summarized the requirements from the assignment text I had pasted earlier and proposed a plan: plain HTML/CSS/JS, ECharts and Leaflet saved in the repo, a slimmed data file made by a script in scripts/, Q1 to Q6 on the full dataset with the price rule $10,000 to $5,000,000, Q7 to Q10 with their own inputs, and a chart type for each question.
- **Checked or changed:** The agent's first assumption was wrong: it said "I'm already signed in" would let it read Canvas, but the built-in browser has its own sign-ins, separate from my Chrome. The due date still has to come from Canvas. Plan not yet approved; no site code changed.
