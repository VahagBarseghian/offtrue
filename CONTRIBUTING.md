# Contributing

Thank you for looking. Small, exact changes are the most welcome.

## A fault

The most useful one is a check that is wrong: something reported that is not a problem, or a problem that is missed. Open an issue with the address of the page, or a few lines of HTML that show it, and the line of the report.

## A change

1. Open an issue first if the change is large. It saves your time.
2. Run `npm test`. It needs Node 22.4 and an installed Chrome or Edge; without a browser, the tests that need one are skipped, and said. On Linux, install a few typefaces first, because the tests look at those that really draw the page: `fonts-liberation`, `fonts-dejavu-extra`, and `fonts-thai-tlwg`.
3. Add a test. Rules live in `src/judge.js` and need no browser: give them measures, and look at what they say.
4. Add the sentence in both languages, in `src/words.js`: what, why, what to do.

## Where things are

| File | What it does |
| --- | --- |
| `src/browser.js` | finds a browser and speaks to it |
| `src/measure.js` | runs in the page and measures |
| `src/check.js` | scrolls, photographs, and gathers |
| `src/judge.js` | turns measures into problems |
| `src/words.js`, `src/report.js` | write the report |

## What we keep

- No dependencies, and nothing to download.
- A number with every problem. If it cannot be measured, it does not belong here.
- Few checks that are right, before many that are noisy.

## What we leave out

Marks out of a hundred, opinions about taste, and corrections made without asking.
