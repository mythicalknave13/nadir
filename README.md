# Nadir: a private chemo care companion

[![CI](https://github.com/mythicalknave13/nadir/actions/workflows/ci.yml/badge.svg)](https://github.com/mythicalknave13/nadir/actions/workflows/ci.yml) ![Lighthouse accessibility 100](https://img.shields.io/badge/Lighthouse%20accessibility-100-brightgreen) ![License Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue)

**Nadir helps chemotherapy patients and their families understand lab reports, follow the treatment calendar, and know when to call the care team.** It reads lab PDFs on the device, uses Firebase AI Logic hybrid inference (Gemini Nano on-device, Gemini in the cloud as fallback), and leaves every warning to fixed clinical rules, never to AI.

Built for **#BuildHybridAI 2026** (Web / Chrome).

**Try it in 60 seconds:** https://nadir-care.web.app/?judge (no sign-in; a fictional patient on cycle 2, day 12, in the low-count window with very low neutrophils. Type "shivering since evening, temp 38.4", tap Check, then Save and see what to do. Uses a separate demo database.) For on-device AI, open it in desktop Chrome with Gemini Nano available.

## For judges: criteria → evidence

| Criterion | Where to look |
|---|---|
| Technological implementation | Mode per data type (`src/lib/policy.ts`), leak gate + `inferenceSource` ledger (`src/lib/hybrid.ts`), answer guard (`src/lib/guard.ts`), **egress test that proves what leaves the device** (`src/lib/egress.test.ts` → [`evidence/egress.json`](evidence/egress.json)), **published eval** ([`eval/RESULTS.md`](eval/RESULTS.md)), Firestore rule tests on the emulator (`rules-tests/`), 98 unit tests, CI on every push |
| Design | One flow: language and setup → upload PDF → values checked against the lab's own range → plain explanation → call-now alert with a one-tap call to the care team. Judge mode at `/?judge`, or **Try a sample patient** on the welcome screen. Lighthouse accessibility 100, 44 px touch targets, works offline after the first visit |
| Potential impact | Personal cycle patterns from the person's own history, kept on the device. Fever during the nadir window is a medical emergency; Indian lab PDFs, Malayalam/Hindi, patchy connectivity (`docs/india_context.md`) |
| Quality of the idea | Hybrid is required by the problem: health data stays on the device; the cloud gets only de-identified text, only with consent, and only after a leak gate |

> Nadir supports, and never replaces, the oncology team. Thresholds are configurable and must be reviewed by clinicians before real-world use.

## The problem

- Between hospital visits, patients and caregivers can't tell whether a symptom or a lab value is normal or an emergency. A fever while neutrophils are low can become life-threatening within hours.
- In India, lab reports arrive as PDFs (often on WhatsApp) with varied layouts and units (lakhs/cumm, SGPT, TLC). Many patients travel hours to a regional cancer centre, only to have chemo deferred because their counts are too low.
- Liver and kidney tests that a medicine's label recommends are sometimes skipped to save the family money, and nobody tells the patient they matter.
- Health data is as private as data gets, and connectivity is patchy.

## What Nadir does

| Feature | How |
|---|---|
| **Treatment calendar** | Cycle length, day, low-immunity (nadir) window, blood tests the team asked for, .ics export |
| **Lab PDF reader** | pdf.js in the browser → rule-based redaction → dictionary of 25+ oncology analytes with Indian and SI unit conversion → AI only for lines the dictionary can't read |
| **Grounding check** | Every value must appear verbatim in the report, convert to a known unit and be physically plausible. Anything uncertain is shown for confirmation and never used for warnings until confirmed |
| **Cycle-aware warnings** | Five plain levels: *Call now · Contact today · Watch closely · Mention at next visit · For information*. Each shows its source. A very low blood count with no fever gives "Watch closely" and lists exactly what to watch for; the same result with a logged fever becomes "Call now". Several call-now reasons are shown as one card with one call button |
| **Check before you travel** | Before a cycle, flags counts below common treatment thresholds: "Call your oncology team before you travel" |
| **Drug-aware test reminders** | If your medicine's prescribing information recommends liver/kidney/electrolyte tests and none are on record, Nadir recommends one |
| **Daily check-in** | Temperature and tap-to-select symptoms, based on UKONS triage; two or more "today" problems escalate to "call now" |
| **In your own words** | The first thing on Today. Type how you feel ("shivering since evening, temp 38.4") and tap Check. The AI only ticks the matching warning signs and fills in the temperature for the person to confirm; a fixed word check runs every time, so a clear word like "shivering" is never missed even with no AI available. The fixed rules then decide what to do |
| **One tap to the care team** | Setup and the Plan tab save the hospital and its 24-hour number; every "call now" and "contact today" warning shows a call button |
| **Care circle** | A family member gets the alert level and title only, never values or reports |
| **Cycle patterns** | Every report and check-in is placed on its cycle day, on the device: "Neutrophils lowest on days 10 to 11 of each cycle", "dropped further in cycle 2", "mouth sores start around day 7". Plain arithmetic, no AI; one chart overlays every cycle against the expected low window |
| **Your history stays yours** | Stored only on the device; the browser is asked to keep it permanently, and a password-locked backup (AES-256, made on the device) can be saved and restored on a new phone |
| **Plain-language explanations** | "Explain my result", in English on-device, or Malayalam/Hindi via cloud. The language is chosen on the welcome screen; warnings and app text stay in checked English |

## Evidence

**Eval on 30 synthetic reports in six layouts** (Indian, UK SI, US, pipe tables, a messy Indian layout), no AI involved. Full table and every miss: [`eval/RESULTS.md`](eval/RESULTS.md). Run it with `npm run eval`.

| Check | Result |
|---|---|
| Right test found | 226 / 226 |
| Value correct after unit conversion | 217 / 226 (the other 9 had no unit printed; they are held back for the person to confirm, never guessed) |
| Values read wrongly | 0 |
| Identifiers removed by rules | 95 / 100 (the 5 left are unlabelled all-capitals names; the leak gate blocks them before any cloud request) |
| Answer guard | 13 / 13 good answers allowed (including a real Gemini Nano answer), 19 / 19 bad answers caught |

The first eval run found two real gaps (UK "Patient:" labels and plain "Bilirubin"); both are fixed.

**What leaves the device:** [`evidence/egress.json`](evidence/egress.json) is written by the egress test. With cloud allowed, the only text that reached the cloud from a report containing a name, phone, email, patient ID and doctor was one line the dictionary could not read: `Retic Count Corrected 1.2 percent`.

**Database rules:** `npm run test:rules` runs the Firestore emulator and checks that alerts not decided by the rules, alerts with health values, edits, deletes and any other collection are all rejected.

**Hosting hardening:** Content-Security-Policy, `nosniff`, `Permissions-Policy` and `no-referrer` headers (`firebase.json`). A service worker caches only the app's own files (never health data), so Nadir opens with no internet after the first visit.

## How hybrid inference is used

Every model call goes through one router (`src/lib/hybrid.ts`). A privacy policy (`src/lib/policy.ts`) picks the mode from **what kind of data** is in the request:

| Data | Mode | Why |
|---|---|---|
| Report lines, results, symptoms (health data) | `ONLY_ON_DEVICE` by default | Private, free, works offline |
| The same, after the user allows cloud AI | `PREFER_ON_DEVICE` (cloud fallback) | Works on phones and low-spec laptops; identifiers removed and leak-checked first |
| Malayalam / Hindi output, scanned image, long summary | `ONLY_IN_CLOUD`, only with consent | Beyond what Chrome's built-in model supports |
| "What is this test?" (general education, test name only) | `ONLY_IN_CLOUD` | No personal data at all, so the larger model answers |
| "Never use cloud AI" setting, or Remote Config `force_on_device` | Every cloud path blocked | User control and a remote kill switch |

**Three layers protect the boundary:**
1. **Redaction by rules** before any AI step: `runHybrid()` only accepts `RedactedText`, a type produced by the redactor.
2. **Leak gate:** any request that could reach the cloud is re-scanned for names, phone numbers, IDs, emails and details known on the device (for example the patient's name). One hit and the request is blocked; nothing is sent.
3. **Privacy ledger** (Privacy tab): every request shows the mode, where it actually ran (`response.inferenceSource`), the reason, the bytes that left the device, and exactly what the cloud received, with a running "bytes left this device" total.

**The AI can never contradict the numbers.** Low / high / within range comes from the lab's printed range. The AI must open with that sentence; an answer that contradicts it, adds a number not on the report, mentions a dose or sounds like a diagnosis is withheld and the checked facts are shown instead (`src/lib/guard.ts`).

**Alerts are decided by rules, not AI,** and Firestore rules accept a care-circle alert only if `decidedBy == 'rules'` and it carries no health values.

**On-device structured output:** extraction uses a JSON schema via `onDeviceParams.promptOptions.responseConstraint` and `responseMimeType: application/json` in the cloud.

## Firebase products

- **Firebase AI Logic** (hybrid inference, Gemini Developer API), `firebase/ai`
- **App Check** with reCAPTCHA Enterprise (debug token on localhost)
- **Authentication** (anonymous), used for care-circle access
- **Cloud Firestore** for care-circle alert events only (`firestore.rules` allow just `{level, title, at, decidedBy}`, and only rule-decided alerts)
- **Remote Config** for the cloud model name, rule threshold overrides and the `force_on_device` kill switch
- **Hosting**

## Clinical basis

Every rule carries a source, shown in the app. Summary:

- Fever: ASCO/IDSA 2018 febrile neutropenia guideline; NICE CG151; CDC and Cancer Research UK patient advice (≥38.0 °C call now; 37.5–37.9 °C re-check, or call if unwell)
- Lab grading: NCI CTCAE v6.0 (2025); for example ANC < 500/µL, platelets < 25,000/µL
- Pre-treatment thresholds: ANC 1,500/µL and platelets 100,000/µL (Cancer Care Ontario, drug labels); teams vary
- Drug monitoring: FDA prescribing information (DailyMed) for 16 common anticancer medicines
- Symptoms: UKONS 24-hour triage tool
- Evidence for symptom monitoring: Basch et al., JCO 2016 (quality of life, fewer ER visits); PRO-TECT, JAMA 2022 and Nature Medicine 2025 (longer time before decline in function and quality of life, fewer ER visits; no survival benefit)

Full evidence notes: `docs/evidence.md`.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 98 tests: parser, rules, patterns, backup, privacy policy, answer guard, egress (what leaves the device), free-text symptoms, judge scenario
npm run eval       # eval on 30 synthetic reports → eval/RESULTS.md
npm run test:rules # Firestore rule tests on the emulator (needs Java)
```

**On-device AI in Chrome:** Chrome 138+ desktop, 22 GB free disk. On machines below the hardware bar you can test with `chrome://flags` → *Prompt API for Gemini Nano* = Enabled and *Enables optimization guide on device* = Enabled BypassPerfRequirement.

**App Check on localhost:** the first run prints a debug token in the browser console. Add it in Firebase console → App Check → Apps → ⋮ → Manage debug tokens.

**Deploy:** `npm run deploy` (needs `firebase login`).

Sample reports (fictional patients) are in `public/samples/`.

## Limitations, honestly

- Thresholds and the drug table need clinical review before real use; they're configurable for that reason.
- Only text-based PDFs are read fully on-device. Scanned reports need the cloud, with consent.
- Care-circle alerts appear while the caregiver's app is open (web notifications); background push (FCM) is the next step.
- Nadir has not been evaluated with patients yet. The next step is a caregiver pilot at a Kerala cancer centre.

## License

Apache 2.0
