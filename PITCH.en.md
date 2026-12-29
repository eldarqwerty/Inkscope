# Inkscope at Infomatrix 2027

## 90-second pitch

**0–15 seconds.** “This loan says 150,000 tenge. How much actually reaches the borrower? In this example, 145,500. A fee in clause 3 accounts for the difference. Inkscope helps first-time borrowers find terms like this before signing.”

**15–50 seconds.** Open the English practice report at `/en/scan?sample=loan&snow=0`. Tell the judges it uses a fictional contract and a prepared report. Open **View clauses** under cash after the fee. Point out the 4,500 ₸ deduction. Move the late payment slider from ten to eleven days. Explain that the formula illustrates the written terms and legal caps may apply. In **Fix & recheck**, open the first proposal, apply it to the copy, then choose **Recheck wording**. Show that the fee wording changed while the penalty clause remains. A revised contract still needs review.

**50–70 seconds.** “Gemma 4, an open model, generates explanations. Our code searches the laws for each clause, lets it cite only the articles it was given, checks whether each quoted passage appears in pasted text, and marks claims with missing evidence as uncertain. Independent browser rules also flag three common patterns in English and Russian employment contracts. With the model unavailable, those checks and practice reports still work. Photos are read on the device. Full analysis requires the model.”

**70–90 seconds.** “We want to test sponsored student workshops with universities. For a rental agent checking 14 contracts a month, our proposed 1,990 tenge plan would cost less than 14 separate checks at 150 tenge each. We want to measure how many students correctly spot a hidden cost with and without Inkscope. We are seeking a university partner and an independent reviewer for the accuracy study.”

## Live demo if time allows

Open the text tab, choose Kazakhstan and paste this fictional clause. A local result appears before pressing the AI button.

> Employment agreement. The employee works 48 hours per week. Pay is specified in a separate clause.

Show the quoted phrase and its source. Explain that it is a prompt to check context and exceptions. If the API is available, run a live analysis as a separate step.

## Questions to prepare for

- **What have you measured?** The repository contains a scoring tool and study protocol. Report accuracy and student outcomes once independently collected.
- **How much law do you cover?** The base stores eight acts with 1,757 articles. The search covers the 792 that can apply to contracts between private parties. We explained 25 of them and compared those explanations with the official text by hand; show that list and its review date. No lawyer has reviewed the base. The main workflows concern employment, rental and microloan contracts. Official citations and verbatim quotes help users inspect the result. They cannot establish legal applicability by themselves.
- **Who pays?** The free beta tests demand. A university pilot is the primary sales hypothesis. An occasional user could pay for one analysis. The 150 ₸ figure is a proposed test price.
- **Do you have an English drafting feature?** English reports and the demo are available. Drafts are available in English and Russian.

See [the pilot protocol](evaluation/README.md) for accuracy, source review and participant study procedures.
