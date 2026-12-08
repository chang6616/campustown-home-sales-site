# After cleaning: Q1 to Q6 with the site's data rules

Saved on 2026-12-07 after the data rules were switched on in `js/util.js` (`RULES`):

- Price scope: `sale_price` from $10,000 to $5,000,000 inclusive (35,371 of 35,442 rows), except Q2 and the "all rows" half of Q3.
- Days on market = `contract_date` − `list_date`, rows with both dates only, negative values excluded (there are none).
- Q6: rows with a valid price and `tax_annual_amount` above $0 and below 10% of `sale_price`.
- Price per square foot skips `living_area_sqft` = 0.

The tables below are the output of `python checks/answers_q1_q6.py`. `python checks/site_vs_key.py` compared all 619 values the site computes for Q1 to Q10 (Q7 to Q10 at five different settings) with independent pandas answers: 0 differences.

## What changed compared with `checks/before_cleaning.md`

| Question | Before (raw) | After (rules) |
|---|---|---|
| Q1 | Davis, CA $889,000 | Davis, CA $889,000 (Chapel Hill drops from $735,000 to $734,000, Charlottesville from $615,000 to $613,000) |
| Q2 | Athens, GA 32.8% | Same: Q2 uses all rows |
| Q3 | No rank changes (both halves used all rows) | Athens, GA down 2 (9 → 11); Madison, WI up 1 (10 → 9); State College, PA up 1 (11 → 10) |
| Q4 | UNC Chapel Hill −4.9% | UNC Chapel Hill −4.6%; Illinois still the largest increase, +7.6% |
| Q5 | Georgia 27 days; four areas tied at 7 | Same, on 28,028 instead of 28,042 sales |
| Q6 | **University of Virginia 46.91%** (one $1,000,000,000 tax bill) | **University of Illinois 1.93%**; Virginia falls to 0.77% |

---


Rows in dataset: 35,442. Rows in price scope: 35,371. Rows used where the price scope applies: 35,371.

## Q1. Highest median sale price by city
**Answer:** Davis, CA ($889,000)

| City | Median sale price | Sales |
|---|---:|---:|
| Davis, CA | $889,000 | 941 |
| Pittsboro, NC | $876,986 | 92 |
| Chapel Hill, NC | $734,000 | 2,705 |
| Charlottesville, VA | $613,000 | 2,759 |
| Middleton, WI | $611,000 | 645 |
| Carrboro, NC | $605,000 | 205 |
| Ann Arbor, MI | $572,000 | 3,007 |
| Newberry, FL | $439,995 | 152 |
| State College, PA | $430,000 | 1,348 |
| Madison, WI | $421,000 | 5,061 |
| Savoy, IL | $402,700 | 247 |
| West Lafayette, IN | $379,900 | 1,559 |
| Athens, GA | $370,000 | 2,805 |
| Gainesville, FL | $350,000 | 5,467 |
| Iowa City, IA | $342,000 | 1,909 |
| Lafayette, IN | $260,000 | 3,053 |
| Champaign, IL | $240,000 | 2,285 |
| Urbana, IL | $229,900 | 1,131 |

## Q2. Mean furthest above median (all rows)
**Answer:** Athens, GA (32.8%). Largest sale there: $81,510,000.

| City | Mean | Median | Sales | Gap (% of median) |
|---|---:|---:|---:|---:|
| Athens, GA | $491,377 | $370,000 | 2,814 | 32.8% |
| Charlottesville, VA | $795,161 | $615,000 | 2,775 | 29.3% |
| Middleton, WI | $709,295 | $611,000 | 645 | 16.1% |
| Champaign, IL | $277,276 | $240,000 | 2,286 | 15.5% |
| Gainesville, FL | $403,359 | $350,000 | 5,477 | 15.2% |
| Ann Arbor, MI | $656,992 | $571,000 | 3,021 | 15.1% |
| Iowa City, IA | $389,734 | $342,000 | 1,909 | 14.0% |
| Chapel Hill, NC | $837,117 | $735,000 | 2,716 | 13.9% |
| Madison, WI | $477,144 | $421,000 | 5,061 | 13.3% |
| Newberry, FL | $497,060 | $439,995 | 152 | 13.0% |
| State College, PA | $473,504 | $430,000 | 1,351 | 10.1% |
| Davis, CA | $976,896 | $889,000 | 941 | 9.9% |
| West Lafayette, IN | $416,652 | $379,900 | 1,559 | 9.7% |
| Pittsboro, NC | $954,457 | $876,986 | 92 | 8.8% |
| Lafayette, IN | $282,797 | $260,000 | 3,057 | 8.8% |
| Urbana, IL | $246,549 | $229,900 | 1,131 | 7.2% |
| Savoy, IL | $420,053 | $402,700 | 247 | 4.3% |
| Carrboro, NC | $612,495 | $601,250 | 208 | 1.9% |

## Q3. Rank by mean sale price, all rows vs price scope
**Answer:** Athens, GA down 2 (9 to 11); Madison, WI up 1 (10 to 9); State College, PA up 1 (11 to 10)

| City | Mean, all rows | Mean, price scope | Rank, all rows | Rank, price scope | Change |
|---|---:|---:|---:|---:|---:|
| Davis, CA | $976,896 | $976,896 | 1 | 1 | +0 |
| Pittsboro, NC | $954,457 | $954,457 | 2 | 2 | +0 |
| Chapel Hill, NC | $837,117 | $823,824 | 3 | 3 | +0 |
| Charlottesville, VA | $795,161 | $759,055 | 4 | 4 | +0 |
| Middleton, WI | $709,295 | $709,295 | 5 | 5 | +0 |
| Ann Arbor, MI | $656,992 | $653,388 | 6 | 6 | +0 |
| Carrboro, NC | $612,495 | $621,410 | 7 | 7 | +0 |
| Newberry, FL | $497,060 | $497,060 | 8 | 8 | +0 |
| Athens, GA | $491,377 | $455,639 | 9 | 11 | -2 |
| Madison, WI | $477,144 | $477,144 | 10 | 9 | +1 |
| State College, PA | $473,504 | $474,550 | 11 | 10 | +1 |
| Savoy, IL | $420,053 | $420,053 | 12 | 12 | +0 |
| West Lafayette, IN | $416,652 | $416,652 | 13 | 13 | +0 |
| Gainesville, FL | $403,359 | $394,709 | 14 | 14 | +0 |
| Iowa City, IA | $389,734 | $389,734 | 15 | 15 | +0 |
| Lafayette, IN | $282,797 | $283,162 | 16 | 16 | +0 |
| Champaign, IL | $277,276 | $277,394 | 17 | 17 | +0 |
| Urbana, IL | $246,549 | $246,549 | 18 | 18 | +0 |

## Q4. Percent change in median sale price, 2024 to 2025
**Answer:** largest increase University of Illinois Urbana-Champaign (+7.6%). Decreases: University of California, Davis (-1.7%), The University of North Carolina at Chapel Hill (-4.6%).

| Campus area | Median 2024 | Median 2025 | Change |
|---|---:|---:|---:|
| University of Illinois Urbana-Champaign | $245,000 | $263,500 | +7.6% |
| University of Virginia | $614,923 | $650,000 | +5.7% |
| University of Wisconsin-Madison | $430,000 | $450,000 | +4.7% |
| The Pennsylvania State University | $425,000 | $439,000 | +3.3% |
| The University of Iowa | $345,000 | $355,000 | +2.9% |
| University of Michigan | $571,000 | $585,000 | +2.5% |
| Purdue University | $301,000 | $307,000 | +2.0% |
| University of Florida | $355,000 | $360,000 | +1.4% |
| University of Georgia | $370,950 | $374,950 | +1.1% |
| University of California, Davis | $900,000 | $885,000 | -1.7% |
| The University of North Carolina at Chapel Hill | $745,000 | $710,500 | -4.6% |

## Q5. Median days on market
**Answer:** slowest University of Georgia (27 days); fastest University of Illinois Urbana-Champaign, University of Michigan, University of Virginia, University of Wisconsin-Madison (7 days). Negative values found: 0.

| Campus area | Median days on market | Sales used |
|---|---:|---:|
| University of Georgia | 27 | 2,278 |
| University of Florida | 25 | 4,505 |
| The University of Iowa | 23.5 | 1,248 |
| University of California, Davis | 11 | 792 |
| Purdue University | 10 | 3,896 |
| The University of North Carolina at Chapel Hill | 10 | 2,408 |
| The Pennsylvania State University | 8 | 908 |
| University of Illinois Urbana-Champaign | 7 | 2,868 |
| University of Michigan | 7 | 2,448 |
| University of Virginia | 7 | 2,049 |
| University of Wisconsin-Madison | 7 | 4,628 |

## Q6. Total annual property tax as a percent of total sale price
**Answer:** highest University of Illinois Urbana-Champaign (1.93%); lowest Purdue University (0.63%).

| Campus area | Total tax | Total sale price | Sales used | Tax burden |
|---|---:|---:|---:|---:|
| University of Illinois Urbana-Champaign | $19,456,633 | $1,008,225,786 | 3,636 | 1.93% |
| University of Michigan | $29,238,330 | $1,930,761,583 | 2,966 | 1.51% |
| University of Wisconsin-Madison | $40,307,653 | $2,810,010,038 | 5,582 | 1.43% |
| The University of Iowa | $10,136,022 | $743,991,690 | 1,908 | 1.36% |
| University of Florida | $26,482,946 | $2,194,169,195 | 5,506 | 1.21% |
| University of California, Davis | $10,084,922 | $901,766,620 | 925 | 1.12% |
| The Pennsylvania State University | $6,795,791 | $632,902,325 | 1,335 | 1.07% |
| University of Georgia | $10,514,026 | $1,271,822,826 | 2,789 | 0.83% |
| The University of North Carolina at Chapel Hill | $18,572,061 | $2,380,212,954 | 2,921 | 0.78% |
| University of Virginia | $15,771,539 | $2,054,803,788 | 2,710 | 0.77% |
| Purdue University | $8,969,536 | $1,423,523,850 | 4,405 | 0.63% |

