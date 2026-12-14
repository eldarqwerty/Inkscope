# Inkscope at Infomatrix 2027

## 90-second pitch

**0–15 seconds.** “This loan says 150,000 tenge. How much actually reaches the borrower? In this example, 145,500. A fee in clause 3 accounts for the difference. Inkscope helps first-time borrowers find terms like this before signing.”

**15–50 seconds.** Open the English practice report at `/en/scan?sample=loan&snow=0`. Tell the judges it uses a fictional contract and a prepared report. Jump from the warning to the clause, open the official Adilet reference, and show the question the borrower can ask. Switch to Russian to show the localized report.

**50–70 seconds.** “Gemini generates explanations. Our code restricts which legal articles it can cite, checks whether each quoted passage appears in pasted text, and marks claims with missing evidence as uncertain. Independent browser rules also flag three common patterns in English and Russian employment contracts. With Gemini unavailable, those checks and practice reports still work. OCR and full analysis require the model.”

**70–90 seconds.** “Our first subscription customers could be rental agents who review at least 11 leases a month. Universities could sponsor workshops for students. We want to measure how many students correctly spot a hidden cost with and without Inkscope. We are seeking a university partner and an independent reviewer for the accuracy study.”

## Live demo if time allows

Open the text tab, choose Kazakhstan and paste this fictional clause. A local result appears before pressing the AI button. The Russian text is intentional because the browser rules currently cover English and Russian employment contracts.

> Employment agreement. The employee works 48 hours per week. Pay is specified in a separate clause.

Show the quoted phrase and its source. Explain that it is a prompt to check context and exceptions. If the API is available, run a live analysis as a separate step.

## Questions to prepare for

- **What have you measured?** The repository contains a scoring tool and study protocol. Report accuracy and student outcomes once independently collected.
- **How much law do you cover?** Show the current curated source list and its last recorded review date. The main workflows concern employment, rental and microloan contracts. Official citations and verbatim quotes help users inspect the result. They cannot establish legal applicability by themselves.
- **Who pays?** The free beta tests demand. A university pilot is the primary sales hypothesis. An occasional user could pay for one analysis. The 490 ₸ figure is a proposed test price.
- **Do you have an English drafting feature?** English reports and the demo are available. Drafts are available in English and Russian.

See [the pilot protocol](evaluation/README.md) for accuracy, source review and participant study procedures.
