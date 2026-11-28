# Nadir eval results

Generated 2026-11-28 by `npm run eval` on 30 synthetic reports (`eval/generate.ts`; invented patients, labs and values) in six layouts: Indian columns, Indian colon style, UK SI units, US conventional units, pipe tables, and a deliberately messy Indian layout (lakh-style commas, missing units, Low/High words).

The eval runs the same on-device steps as the app, **without any AI**: rule-based redaction → dictionary parser → unit conversion. It starts from text lines; reading the PDF layout itself is covered by the three sample PDFs in `public/samples`.

## Summary

| Check | Result |
|---|---|
| Tests read (right test found) | 226 / 226 (100.0%) |
| Values correct after unit conversion (within 1%) | 217 / 226 (96.0%) |
| Values held back because the unit was not printed (shown for the person to confirm, never guessed, never used for warnings) | 9 |
| Values read wrongly | 0 |
| Extra rows (a test that was not on the report) | 0 |
| Identifiers removed by redaction (names, phones, IDs, emails, addresses) | 95 / 100 (95.0%) |
| Reports where an identifier survived redaction, so the leak gate would block any cloud request (the patient name is known on the device) | 5 / 30 |
| Answer guard: good AI answers allowed | 13 / 13 |
| Answer guard: bad AI answers caught (wrong direction, invented numbers, doses, treatment changes, diagnoses) | 19 / 19 |

## By layout

| Layout | Tests read | Values correct | Extra rows | Identifiers removed |
|---|---|---|---|---|
| india-columns | 42/42 | 42/42 | 0 | 15/15 |
| india-colon | 42/42 | 42/42 | 0 | 20/20 |
| uk-si | 39/39 | 39/39 | 0 | 15/15 |
| us-conventional | 21/21 | 21/21 | 0 | 15/15 |
| pipe-table | 41/41 | 41/41 | 0 | 15/15 |
| india-messy | 41/41 | 32/41 | 0 | 15/20 |

## Honest misses

| Report | Layout | What went wrong | Detail |
|---|---|---|---|
| R06 | india-messy | identifier left after redaction | Rajesh Mathew |
| R06 | india-messy | unit not printed: value kept but not converted, person asked to confirm | hb |
| R12 | india-messy | identifier left after redaction | Anitha Khan |
| R12 | india-messy | unit not printed: value kept but not converted, person asked to confirm | bili_total |
| R12 | india-messy | unit not printed: value kept but not converted, person asked to confirm | creat |
| R18 | india-messy | identifier left after redaction | Anitha Reddy |
| R18 | india-messy | unit not printed: value kept but not converted, person asked to confirm | hb |
| R18 | india-messy | unit not printed: value kept but not converted, person asked to confirm | creat |
| R24 | india-messy | identifier left after redaction | Priya George |
| R24 | india-messy | unit not printed: value kept but not converted, person asked to confirm | hb |
| R24 | india-messy | unit not printed: value kept but not converted, person asked to confirm | bili_total |
| R24 | india-messy | unit not printed: value kept but not converted, person asked to confirm | creat |
| R30 | india-messy | identifier left after redaction | Meera Nair |
| R30 | india-messy | unit not printed: value kept but not converted, person asked to confirm | creat |




## What the first run found (and we fixed)

- UK reports label the name "Patient:"; redaction only knew "Name:" style labels. 5 names were left. Fixed in `src/lib/redact.ts`.
- UK reports print plain "Bilirubin" for total bilirubin; the dictionary did not know it. Fixed, with a test that a "Bilirubin Direct" line is never read as total.
- Still open: an all-capitals name on a line with no label (messy layout). Rules alone cannot tell it from a heading. The leak gate catches it when the patient name is stored on the device; otherwise it stays on the device, because report text only leaves it with consent.

## What a miss means in the app

- A test that is not read is never used for warnings. The person sees the report lines to check, and AI may read the line (on-device by default).
- An identifier left by redaction is caught by the leak gate before any cloud request, as long as it matches a known pattern or a detail stored on the device (the patient name). An all-capitals name with no label is the hardest case.
- A rejected good AI answer is replaced by the checked facts, so the cost is a plainer explanation, not a wrong one.
