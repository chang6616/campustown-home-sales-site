# Before cleaning: Q1 to Q6 on the raw data

Saved on 2026-12-07 from the first working version of the site (git branch `part2`), with every data rule switched off in `js/util.js` (`RULES`): no price scope, no Q6 tax rule, no exclusions. Every row counts.

The tables below are the output of `python checks/answers_q1_q6.py --raw`, which reads the SQLite copy of the data. The site's written answers on that version showed the same numbers (checked in a headless browser): Davis, CA $889,000; Athens, GA 32.8%; no rank changes in Q3; Illinois +7.6% with UC Davis −1.7% and UNC Chapel Hill −4.9%; Georgia 27 days vs. four areas tied at 7 days; Virginia 46.91% vs. Purdue 0.63%.

Compare with `checks/after_cleaning.md`.

---


Rows in dataset: 35,442. Rows in price scope: 35,371. Rows used where the price scope applies: 35,442.

## Q1. Highest median sale price by city
**Answer:** Davis, CA ($889,000)

| City | Median sale price | Sales |
|---|---:|---:|
| Davis, CA | $889,000 | 941 |
| Pittsboro, NC | $876,986 | 92 |
| Chapel Hill, NC | $735,000 | 2,716 |
| Charlottesville, VA | $615,000 | 2,775 |
| Middleton, WI | $611,000 | 645 |
| Carrboro, NC | $601,250 | 208 |
| Ann Arbor, MI | $571,000 | 3,021 |
| Newberry, FL | $439,995 | 152 |
| State College, PA | $430,000 | 1,351 |
| Madison, WI | $421,000 | 5,061 |
| Savoy, IL | $402,700 | 247 |
| West Lafayette, IN | $379,900 | 1,559 |
| Athens, GA | $370,000 | 2,814 |
| Gainesville, FL | $350,000 | 5,477 |
| Iowa City, IA | $342,000 | 1,909 |
| Lafayette, IN | $260,000 | 3,057 |
| Champaign, IL | $240,000 | 2,286 |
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
**Answer:** no city changes rank.

| City | Mean, all rows | Mean, price scope | Rank, all rows | Rank, price scope | Change |
|---|---:|---:|---:|---:|---:|
| Davis, CA | $976,896 | $976,896 | 1 | 1 | +0 |
| Pittsboro, NC | $954,457 | $954,457 | 2 | 2 | +0 |
| Chapel Hill, NC | $837,117 | $837,117 | 3 | 3 | +0 |
| Charlottesville, VA | $795,161 | $795,161 | 4 | 4 | +0 |
| Middleton, WI | $709,295 | $709,295 | 5 | 5 | +0 |
| Ann Arbor, MI | $656,992 | $656,992 | 6 | 6 | +0 |
| Carrboro, NC | $612,495 | $612,495 | 7 | 7 | +0 |
| Newberry, FL | $497,060 | $497,060 | 8 | 8 | +0 |
| Athens, GA | $491,377 | $491,377 | 9 | 9 | +0 |
| Madison, WI | $477,144 | $477,144 | 10 | 10 | +0 |
| State College, PA | $473,504 | $473,504 | 11 | 11 | +0 |
| Savoy, IL | $420,053 | $420,053 | 12 | 12 | +0 |
| West Lafayette, IN | $416,652 | $416,652 | 13 | 13 | +0 |
| Gainesville, FL | $403,359 | $403,359 | 14 | 14 | +0 |
| Iowa City, IA | $389,734 | $389,734 | 15 | 15 | +0 |
| Lafayette, IN | $282,797 | $282,797 | 16 | 16 | +0 |
| Champaign, IL | $277,276 | $277,276 | 17 | 17 | +0 |
| Urbana, IL | $246,549 | $246,549 | 18 | 18 | +0 |

## Q4. Percent change in median sale price, 2024 to 2025
**Answer:** largest increase University of Illinois Urbana-Champaign (+7.6%). Decreases: University of California, Davis (-1.7%), The University of North Carolina at Chapel Hill (-4.9%).

| Campus area | Median 2024 | Median 2025 | Change |
|---|---:|---:|---:|
| University of Illinois Urbana-Champaign | $245,000 | $263,500 | +7.6% |
| University of Virginia | $615,000 | $650,000 | +5.7% |
| University of Wisconsin-Madison | $430,000 | $450,000 | +4.7% |
| The Pennsylvania State University | $424,500 | $439,000 | +3.4% |
| The University of Iowa | $345,000 | $355,000 | +2.9% |
| University of Michigan | $571,000 | $585,000 | +2.5% |
| Purdue University | $301,000 | $306,900 | +2.0% |
| University of Florida | $355,000 | $360,000 | +1.4% |
| University of Georgia | $371,900 | $374,950 | +0.8% |
| University of California, Davis | $900,000 | $885,000 | -1.7% |
| The University of North Carolina at Chapel Hill | $747,475 | $710,500 | -4.9% |

## Q5. Median days on market
**Answer:** slowest University of Georgia (27 days); fastest University of Illinois Urbana-Champaign, University of Michigan, University of Virginia, University of Wisconsin-Madison (7 days). Negative values found: 0.

| Campus area | Median days on market | Sales used |
|---|---:|---:|
| University of Georgia | 27 | 2,279 |
| University of Florida | 25 | 4,505 |
| The University of Iowa | 23.5 | 1,248 |
| University of California, Davis | 11 | 792 |
| Purdue University | 10 | 3,897 |
| The University of North Carolina at Chapel Hill | 10 | 2,411 |
| The Pennsylvania State University | 8 | 908 |
| University of Illinois Urbana-Champaign | 7 | 2,868 |
| University of Michigan | 7 | 2,450 |
| University of Virginia | 7 | 2,056 |
| University of Wisconsin-Madison | 7 | 4,628 |

## Q6. Total annual property tax as a percent of total sale price
**Answer:** highest University of Virginia (46.91%); lowest Purdue University (0.63%).

| Campus area | Total tax | Total sale price | Sales used | Tax burden |
|---|---:|---:|---:|---:|
| University of Virginia | $1,018,058,100 | $2,170,264,460 | 2,731 | 46.91% |
| University of Illinois Urbana-Champaign | $19,475,440 | $1,008,341,286 | 3,640 | 1.93% |
| University of Wisconsin-Madison | $49,726,851 | $2,813,326,064 | 5,593 | 1.77% |
| University of Michigan | $31,492,805 | $1,945,418,579 | 2,980 | 1.62% |
| University of Florida | $30,707,456 | $2,249,195,028 | 5,539 | 1.37% |
| The University of Iowa | $10,139,552 | $744,002,190 | 1,909 | 1.36% |
| The University of North Carolina at Chapel Hill | $30,665,954 | $2,438,724,781 | 2,960 | 1.26% |
| University of California, Davis | $10,093,784 | $901,826,620 | 926 | 1.12% |
| The Pennsylvania State University | $6,808,964 | $633,346,925 | 1,340 | 1.08% |
| University of Georgia | $11,273,221 | $1,378,437,689 | 2,803 | 0.82% |
| Purdue University | $9,004,114 | $1,428,409,582 | 4,424 | 0.63% |

