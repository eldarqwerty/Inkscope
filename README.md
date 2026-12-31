<p align="center"><img src="public/favicon.svg" width="64" height="64" alt=""></p>

<h1 align="center">Inkscope</h1>

<p align="center">How much could one clause cost you?</p>

<p align="center">
  <a href="https://inkscope-kz.vercel.app/en/scan?sample=rent&amp;snow=0"><strong>Try the rental demo</strong></a> ·
  <a href="https://inkscope-kz.vercel.app/ru/scan?sample=rent&amp;snow=0">Русский</a> ·
  <a href="https://inkscope-kz.vercel.app/kz/scan?sample=rent&amp;snow=0">Қазақша</a> ·
  <a href="PITCH.en.md">90-second pitch</a>
</p>

Inkscope helps people in Kazakhstan review a lease, employment agreement or microloan before signing. A reader can trace a warning to the contract, check the arithmetic and compare revised wording. The beta is free. Reports provide information, and important decisions still need professional advice.

[![Inkscope home page: spot risky terms before you sign, with a microloan clause highlighted](docs/home-en.png)](https://inkscope-kz.vercel.app/en)

## A one-minute walkthrough

The [fictional lease](https://inkscope-kz.vercel.app/en/scan?sample=rent&snow=0) comes with a prepared report. It runs without an AI key or an account.

1. **Find the cost.** Open **View clauses** under the penalty. Clause 6.1 charges 2% of the monthly rent per day. At 220,000 ₸ per month, that comes to 44,000 ₸ over ten days. Legal caps and other terms can change what someone actually owes.
2. **Change the delay.** Move the slider to eleven days. The estimate rises to 48,400 ₸. The browser performs the calculation.
3. **Test a revision.** Open **Fix & recheck**, expand the fifth proposal and select **Apply to copy**. Choose **Recheck wording**. The comparison finds the proposed clause and shows which original passages remain. A changed clause may still carry risk.

Two more examples cover a [4,500 ₸ loan fee](https://inkscope-kz.vercel.app/en/scan?sample=loan&snow=0) and [employment terms](https://inkscope-kz.vercel.app/en/scan?sample=job&snow=0). All three examples have English, Russian and Kazakh versions.

## How a live check works

```mermaid
flowchart TD
  input["Text, PDF or photo in the browser"] --> prep["Read photos on the device, mask the text, show it to the user"]
  prep -->|User submits| api["Express API on Vercel"]
  api -->|Prepared content| ai["Gemma 4 on Cloudflare Workers AI"]
  ai -->|Proposed findings and excerpts| verify["Server checks article IDs and financial inputs"]
  verify -->|Also matches quotes when source text is available| report["Report in the browser"]
  report --> local["Calculate scenarios and compare revisions locally"]
  local -->|Optional new AI check| api
```

| What to inspect | Implementation and limits |
| --- | --- |
| Sources | The [law base](server/law/search.js) stores the official texts of eight acts, 1,757 articles in total. For every clause the server searches the 792 of them that can apply to contracts between private parties, and gives the model up to 24 matches together with the relevant entries of our [25 explained references](shared/kzLaw.js). The model can cite only the IDs it was given. We wrote those 25 explanations and compared them with the official text by hand. The other articles are shown as extracts without our explanation, and no lawyer has reviewed the base. An allowed ID can still point to an inapplicable rule. Photos and scans are read into text [in the browser](src/lib/readPhoto.js) with Tesseract and then go through the same steps. A page that is read badly is refused. |
| Missed risks | [Fixed rules](shared/riskRules.js) add common risks that the model did not mark. They read Russian text only. If the model does not answer, the report is built from the rules and the law search, and says so. |
| Evidence | [Quote matching](shared/evidence.js) tolerates whitespace and typography differences. For text submissions, the API removes unmatched excerpts and marks linked claims as uncertain. Compare scan and photo excerpts with the original yourself. |
| Calculations | [Financial terms](shared/impact.js) require numeric evidence. The model identifies the terms. Code checks the inputs and calculates the amounts. An omitted result can mean insufficient evidence. |
| Revisions | [Local edits](shared/revision.js) require a unique excerpt for automatic replacement. Readers can review the differences and download proposals. |
| Without AI | The three prepared examples, [local employment rules](shared/rules.js), manual lease drafting, the calculator and version comparison remain available. New AI reports, follow-up answers and extracting lease terms from a description require the [online model](server/cloudflare.js) or a local one. |

## Privacy and limits

Use fictional documents for demonstrations. Avoid personal, confidential or restricted material.

- Photos and PDFs are read in the browser and are never uploaded. The browser masks common identifiers in the text and shows it before sending. [Masking](shared/privacy.js) can miss details, so users can edit the text.
- Live analysis sends the prepared content through the [API](server/index.js) to Gemma 4, an open model on Cloudflare Workers AI. Cloudflare [states](https://developers.cloudflare.com/workers-ai/platform/data-usage/) that it does not train on this content and does not retain it after the answer, with limited legal and security exceptions. Each follow-up resends the text. Processing takes place outside Kazakhstan. [Offline mode](docs/SETUP.ru.md) keeps everything on the computer.
- The server refuses files and does not store the text. [Optional history](src/lib/history.js) saves up to 20 reports, including available source text, in the browser. Other users of that browser profile could read them.
- Read the [privacy notice](https://inkscope-kz.vercel.app/en/privacy) and the [Cloudflare terms](https://www.cloudflare.com/terms/), including age and data-use restrictions, before planning a deployment.

## Test results

**The same AI with and without Inkscope.** Gemma 4 E4B got six new fictional contracts twice: once with a plain request, as in a chat, and once through Inkscope. The contracts have 41 risky clauses and 31 fair ones. The answer key was committed before the results were read.

| 31 December 2026, one run | Plain request | With Inkscope |
| --- | --- | --- |
| Right article of the law | 1 of 31 | **21 of 31** |
| Risky clauses found | **39 of 41** | 37 of 41 |
| Fair clauses marked by mistake | 2 of 31 | **0 of 31** |

The model notices risks by itself. It almost always names the wrong article or none. For a clause with 14 days of vacation it cited Article 104 of the Labor Code, which is about the minimum wage. With Inkscope it cited Article 88, which sets at least 24 days.

**Other checks**

| Check | Result |
| --- | --- |
| Online model, Gemma 4 26B: risks found in 92 risky clauses | 88 by the model, 91 with our fixed rules |
| Online model: fair clauses marked by mistake | 1 of 72 |
| Law search, 30 questions not used for tuning | right article in the first five for 18 |
| Words read from 75 generated page images | 98.5% on clean pages, 97.2% on phone photos, 86.2% on poor photos |

**What these numbers do not prove.** All contracts are fictional. The clauses and labels were written with AI help and no lawyer has reviewed them. The rules were improved on the same 92 clauses, so 91 is optimistic. The comparison used the small offline model, not the one on the website, and we did not test ChatGPT. Kazakh has no score yet, and we have not measured whether people notice more risks with Inkscope.

[All results, methods and scripts](evaluation/README.md), including weaker ones. The [automated tests](test/) check software behavior without a live model. [Pricing hypotheses](PRICING.md) are separate, and the beta is free.

## Run locally

Use Node.js 22.12+ or a compatible newer release. Run these commands from the repository root.

```sh
npm ci
npm run build
npm start
```

Open the [local rental demo](http://localhost:3000/en/scan?sample=rent&snow=0). For live analysis, copy `.env.example` to `.env`, set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` on the server and restart. Keep secrets out of Git and client-side variables.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite and the API in development mode |
| `npm test` | Run the Node test suite without a live model |
| `npm run check` | Check server syntax and build the production client |
| `npm run build:static` | Build a static demo in `dist-static/` with live AI calls disabled |

[Deployment and API notes in Russian](docs/SETUP.ru.md) · [Beta setup](BETA.md) · [Pitch in Russian](PITCH.md) · [Official legal sources](https://adilet.zan.kz/)
