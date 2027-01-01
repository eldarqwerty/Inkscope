# Inkscope pilot protocol

## Independent accuracy review

1. Collect 30 de-identified contracts with permission, ideally 10 each for employment, housing and microloans. Include contracts with no issues and a range of languages. Keep them private and exclude every built-in demo document. Follow the applicable AI provider's data terms before sending any document.
2. Freeze the commit, model, jurisdiction, corpus version and input mode. Ask a Kazakhstan lawyer to label in-scope risks by clause and type before seeing the app output. Record article applicability, material exceptions and severity. Keep a separate list of relevant risks outside the curated corpus so the coverage gap is visible.
3. Run each document once under the recorded settings. Record failures and latency, including retries. Have a reviewer map each warning to a clause and risk type. A true positive needs the right clause and risk, and any asserted legal citation must apply. Unconfirmed warnings get distinct IDs and count as false positives. A failed scan has an empty reported list.
4. Copy the shape in `example.json` into a private file. Use consistent IDs per clause and risk. Include clean contracts with empty lists. Record critical risks in `critical`.
5. Run `node scripts/score-pilot.mjs path/to/reviewed-contracts.json`. Report pooled precision, recall, F1, critical misses and scan failures. Repeat by document type and language where the sample supports it. Record raw counts with every rate. A null metric has no denominator. The example is synthetic and only checks the scoring calculation.

## Student study

Recruit 20 students. Use two fictional contracts with comparable difficulty, A and B. Randomly allocate five people to each sequence. A with tool then B without, B without then A with, B with then A without, and A without then B with. Use the same time limit and questions. Ask participants to identify the cost, calculate what they would pay or receive, and cite the relevant clause. Grade using a preset answer key. Track accuracy and median completion time by condition, and report how many participants improved, stayed the same or did worse. Use anonymous IDs and report incomplete attempts.

Use `student-pilot.csv` for the records. Store filled results privately.

## Legal source review

Run `node scripts/law-review-list.mjs` for the list of covered references and official sources. Before a release that changes legal rules and before the March demo, assign a reviewer to check the article text, effective date and exceptions in Adilet. Record each article ID, review date, verdict and reviewer in a private or public review log as appropriate. Update the reference, its localized summaries, linked rules and tests together. Only advance the global review date after checking the full set. A source being reachable does not establish that a rule still applies.

## University pilot economics

Request a one-session trial with a financial literacy instructor. Record the measured cost per completed report with retries, instructor setup time and what the partner would pay for a semester. Keep the proposed 150 ₸ one-off check as a separate pricing hypothesis.

## Scoring the paired study

Run `python3 scripts/score-students.py private/student-pilot.csv`. Use 0 or 1 for the condition, completion and correctness columns. Use attempt 1 and 2 with a consistent sequence label and different contract IDs per participant. For incomplete attempts leave duration and correctness empty. The summary excludes incomplete pairs from both conditions and counts excluded participants. Accuracy is the share of correct answers across the three tasks. Improvement compares each participant's number correct.

## Reviewing changes

Collect full official article extracts in UTF-8 text files named by reference ID, for example `LC-68.txt`. Keep one folder per review date. Run `node scripts/compare-laws.mjs reviewed-folder candidate-folder`. The script ignores whitespace changes and flags differences or missing extracts with source links and a nonzero exit status. It requires both snapshots and cannot detect a new article outside the curated list. Have the reviewer check effective dates before updating the rules.

## Law search and fixed rules

`node scripts/score-law-search.mjs` asks everyday questions and checks whether the right article is among the first results. `node scripts/score-rules.mjs` checks the fixed risk rules. Neither needs a key. Add `--misses` to see the errors.

Results on 29 December 2026:

| Check | Result |
| --- | --- |
| Law search, 30 questions not used for tuning | right article in the first five for 18, in the first ten for 20 |
| Law search, 50 questions used for tuning | in the first five for 48 |
| Rules, 34 risky clauses in formal wording, first run | 25 found (74%), no false marks on 21 fair clauses |
| The same clauses after the rules were corrected | 34 found |
| Rules on template contracts | all planted risks found, because the rules were tuned on the same templates |

Only the first and third rows say something about new contracts. The author of the rules wrote the questions, clauses and labels, and no lawyer has reviewed them.

`CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node scripts/score-ai.mjs 50` sends labelled fictional contracts through the full check with the real model. With `--site` it checks a deployed version.

The site before it moved to Gemma 4, model gemini-3.5-flash-lite, one run each:

| Check | Before the law search | With the law search |
| --- | --- | --- |
| 19 fictional contracts, one per category: answered by the model | 15 | 19 |
| Planted risks found by the model, unanswered counted as missed | 30 of 46 (65%) | 44 of 46 (96%) |
| Same with fixed rules (tuned on these templates) | not measured | 46 of 46 |
| Clauses in new wording (`scripts/score-clauses.mjs`): found by the model | not measured | 58 of 79 (73%), 11 of the misses come from one timeout |
| Fair clauses in new wording marked by mistake | not measured | 1 of 37 |

For the 34 formal clauses the model found 28. The rules as they were before tuning found 25, and only one clause was missed by both, so 33 of 34 is the fairest estimate of the two together. The rules have since been corrected on these clauses, so a new estimate needs new clauses. The samples are small, a repeated run can differ, and no lawyer has reviewed the labels.

Page images, the same 12 fictional contracts of the youth set in five quality levels, one run each on the site as it was then, when Gemini still read the photos:

| | Model looks at the photo | Photo is read into text first |
| --- | --- | --- |
| Answered by the model | 10 | 12 |
| Planted risks found | 19 of 23 (83%) | 23 of 23 |
| Marks that match a label | 19 of 21 | 23 of 24 |
| Different words of the contract read correctly | not measured | 1,332 of 1,361 (98%) |

Three of the four misses in the first column come from one contract that got no answer because the model was overloaded, so part of the gain may be chance. The damage on the pages is simulated.

### Second look at the model's answers

`server/law/fit.js` checks every mark of the model with fixed rules: an article about another subject is replaced, "violates" stays only for articles with a hard limit, and marks on plainly fair clauses are removed. The live site answered five sets of new clauses for leases, jobs and microloans (`clauses-main.json`) and 12 template contracts once. The same answers were then scored without and with the check:

| | Without | With |
| --- | --- | --- |
| Expected article cited, risks that were found | 103 of 109 | 108 of 109 |
| Marks on fair clauses (72 separate clauses, plus the fair clauses of the 12 templates) | 3 | 0 |

These figures are optimistic, because the misses of each set were used to improve the check. On the last set, scored before such changes, the articles were already right without the check (18 of 18), and the first version of the check removed one correct link. That was the reason to never remove a hand-checked article without a clear sign of another subject.

`node scripts/score-fit.mjs` needs no key. None of 2,154 labelled risks is taken for a fair clause, and correct articles stay in place.

Offline mode with `gemma4:e4b` (Q4_K_M) on a 4-core server without a graphics card, the first eight contracts of the list above (`ONE=1 node scripts/score-ai.mjs 19 9001 --only 8 --site http://127.0.0.1:3000`), compared with the online model on the same eight:

| | gemma4:e4b, offline | gemini-3.5-flash-lite |
| --- | --- | --- |
| Risks found by the model alone | 14 of 17 (82%) | 16 of 17 (94%) |
| With fixed rules (tuned on these templates) | 17 of 17 | 17 of 17 |
| Marks that match a label | 17 of 25 | 17 of 17 |
| Time per contract | 2 to 9 minutes | seconds |

One clean page image was read badly offline. "Not returned in full or in part" became "returned not in full but in part", and the year was wrong. The report now warns about this. Paste text in offline mode.

Run `node scripts/build-law-base.mjs` to download the acts again and rebuild `server/law/laws.json`. The file stores the date of each edition. The texts come from adilet.zan.kz.

## The same model with and without Inkscope

`OLLAMA_MODEL=gemma4:e4b node scripts/compare-plain-ai.mjs answers.json` sends six fictional contracts (`clauses-compare.json`) to a local Gemma 4 E4B twice: with a plain request in Russian, as in a chat, and through `/api/analyze`. The plain request asks for every bad clause, an exact quote and the article of the law. One run on 31 December 2026, temperature 0, 4 cores without a graphics card:

| | Plain request | With Inkscope |
| --- | --- | --- |
| Risky clauses found | 39 of 41 | 37 of 41 (34 by the model, 3 by the fixed rules) |
| Fair clauses marked by mistake | 2 of 31 | 0 of 31 |
| Expected article cited, clauses that have one | 1 of 31 | 21 of 31 |
| Median time per contract | 2.5 minutes | 6 minutes |

The contracts were written after the rules, the search and the prompt were finished, and nothing was changed after the run. The key accepts several articles for some clauses, and one right number is enough. The other articles were then compared with the law texts by hand. For the plain request, 19 clauses got an article of the Labor or Civil Code that does not hold the rule in question, for example Article 451 of the Civil Code (sales from vending machines) for a lease. Seven got an act without an article number, and two got the Constitution. Two of Inkscope's four other articles are arguable (`CP-8-1`, `LC-103`), but they are not counted as right.

Inkscope missed two clauses that move repairs to the tenant, a rent that the landlord can change at any time, and unpaid trial shifts. The plain request found all four.

This is one run of the small offline model. It says nothing about ChatGPT or about the larger model on the website. The clauses and the key were written by the AI assistant that wrote most of the code, and no lawyer has reviewed them. The raw answers are in `answers-compare.json`; `--score evaluation/answers-compare.json --misses` counts them again.

### Going through every clause first

After that run the local model got one more instruction: before the report, list every clause and say what the user loses because of it. It is still one request. The website's larger model does not use it. A second set of six fictional contracts (`clauses-compare-2.json`) was written and saved before the change and was not used for tuning. Same computer, 1 January 2027, one run each:

| Gemma 4 E4B | Plain request | Inkscope before | Inkscope now |
| --- | --- | --- | --- |
| Risky clauses found | 41 of 41 | 33 of 41 | 39 of 41 |
| Fair clauses marked by mistake | 4 of 31 | 3 of 31 | 3 of 31 |
| Expected article cited, clauses that have one | 2 of 30 | 14 of 30 | 15 of 30 |
| Median time per contract | 2 minutes | 4.7 minutes | 7 minutes |

The plain request still finds more risks. Inkscope names the right article more often, but only for half of the clauses, and in 8 cases it cited an article that the key does not expect.

The tested version also added clauses that the model listed as harmful but did not explain. With E4B this brought no risk and one more fair clause (4 of 31). With 12B it brought three risks and nine fair clauses, so it was removed after the run. The "now" column counts the same answers without those additions.

Gemma 4 12B finished four of the six contracts. On those four it found 25 of 28 risks, marked 0 of 20 fair clauses and cited 14 of 20 expected articles, in 14 to 16 minutes each. E4B on the same four: 26 of 28, 1 of 20 and 11 of 20. On the two loans 12B failed: once the computer ran out of memory (16 GB), and once the model wrote for 50 minutes without finishing. Replies are now limited to 5,000 tokens. E4B stays the default.

All local runs above used model files from Docker Hub, not from the Ollama library. The library file `gemma4:e4b-it-q4_K_M` was checked later on one contract (`rent-3`): 6 of 7 risks, no fair clause marked. On a Mac the plain tag `gemma4:e4b` downloads another build (MLX), which repeated itself until the reply was cut, so Inkscope now names the exact build.

The answers of both E4B arms are in `answers-compare-2.json`; add `--set=clauses-compare-2` to count them.

## Synthetic contracts

Run `node scripts/make-contracts.mjs` for 10,000 fictional Russian-language contracts, 1,000 in each of ten categories: housing and commercial leases, sales of homes, cars and goods, employment, microloans, private loans, services and works. The output goes to `evaluation/contracts/`, which stays out of Git. The same seed always gives the same files.

Each record lists the planted risks with the exact clause, the reference IDs from the curated base and the amounts. About a quarter have no planted risk. Only leases, employment and microloans have specific articles in the base, so most risks in the other categories have an empty `lawRefIds`.

Run `node scripts/make-contracts.mjs 200 evaluation/contracts-youth 2027 youth` for topics that people aged 18 to 25 often meet: shared rooms, dormitories, part-time jobs, internships, freelance work, online courses, instalments, gyms and vehicle rental. The choice of topics is our own estimate, not survey data.

The wording comes from templates and the labels have not been reviewed by a lawyer. Use the files to test software and find missed clauses. They do not replace the 30 real contracts above, and results on them are not evidence of legal accuracy.

Run `python3 scripts/render-contracts.py <contracts> <fonts> <output>` to turn them into page images. It needs Pillow, numpy and a folder of `.ttf` fonts with Cyrillic, including `LiberationSans-Regular.ttf`. Five quality levels cover a clean page, a scan, a photocopy, a phone photo and a poor phone photo. `images.jsonl` records the font, quality and effects of every contract, so results can be compared by condition. The damage is simulated and does not replace a check on real photos.

## Reading photos in the browser

Photos are read on the device with Tesseract (Russian and Kazakh models). 75 fictional contracts that were not used for tuning, 15 per quality level, printed fonts only, run in Node with the same models and similar light correction:

| Quality | Words right | Numbers right |
| --- | --- | --- |
| clean | 98.5% | 97.9% |
| scan | 97.7% | 99.2% |
| photo | 97.2% | 93.0% |
| copy | 95.1% | 98.1% |
| poor | 86.2% | 91.1% |

10 of the 75 pages were refused because the reader was not confident enough. In the 65 accepted ones the fixed rules found 126 of the 130 risks they find in the exact text, and a surname or street stayed visible in 3 contracts. These are rendered pages, not real phone photos. Handwriting is read badly.

## Gemma 4 instead of Gemini

The site now uses `gemma-4-26b-a4b-it` on Cloudflare Workers AI, because Gemini's free tier may train on submitted content. The same five sets of clauses for leases, jobs and microloans, one run each on 29 December 2026:

| | gemini-3.5-flash-lite | gemma-4-26b-a4b-it |
| --- | --- | --- |
| Risks found by the model alone | 81 of 92 (88%) | 88 of 92 (96%) |
| With fixed rules (tuned on Gemini's misses in these sets) | 92 of 92 | 91 of 92 |
| Expected article cited, risks that were found | 90 of 91 | 87 of 90 |
| Marks on fair clauses | 0 of 72 | 1 of 72 |

Two requests write one report at the same time, about 140 neurons together, so the free 10,000 a day last for about 70 checks. The answer takes about 10 to 40 seconds and depends on how busy Cloudflare is. In Kazakh the model alone found most of the planted risks in three samples, but there is no scored set yet. The author wrote the clauses and labels, and no lawyer has reviewed them.
