# Febrile neutropenia and symptom red flags for adults receiving chemotherapy at home

Research date: 27 Nov 2026. Several primary pages (PubMed, Annals of Oncology/ESMO full text, NHS.uk, Macmillan infection page, CRUK chemo infection page, UKONS hosts via shell) could not be fetched (CAPTCHA or client errors). Any finding listed below was read from a page that loaded. Anything recalled but not verified is in Gaps.

## 1. Official clinical definitions of febrile neutropenia (ASCO/IDSA, ESMO, NCCN, NICE CG151)

### Takeaway
The two definitions that disagree most, and so matter most for app rules, are ASCO/IDSA 2018 (US style: a single oral reading of 38.3 °C or higher, or 38.0 °C or higher held for 1 hour) and NICE CG151 (UK: above 38 °C, or other signs of sepsis, with neutrophils at or below 0.5 x 10^9/L). Both are clinician thresholds. Patient-facing UK advice uses a lower trigger (see Section 2).

### Cited Findings
- ASCO/IDSA "Outpatient Management of Fever and Neutropenia in Adults Treated for Malignancy", J Clin Oncol 2018;36:1443-1453, published 20 Feb 2018. It defines fever as a single oral temperature of 38.3 °C (101 °F) or higher, or 38.0 °C (100.4 °F) or higher sustained over 1 hour. The Guideline Central summary page shows "Last Updated" 16 Dec 2022 (metadata says 2 Oct 2024), and I found no new full guideline after 2018. The summary page did not show the ANC cutoff. — [Guideline Central summary of ASCO/IDSA 2018](https://guidelinecentral.com/guideline/7416); PubMed record [PMID 29461916](https://pubmed.ncbi.nlm.nih.gov/29461916/) (CAPTCHA blocked)
- ASCO/IDSA 2018 sets these outpatient-management conditions: home thermometry, daily or frequent phone contact to confirm the fever has resolved, and a caregiver at home 24 hours a day. — [Guideline Central](https://guidelinecentral.com/guideline/7416)
- NICE CG151 (Neutropenic sepsis, published Sept 2012), rec 1.4.4.1: neutropenic sepsis is diagnosed in patients having anticancer treatment whose neutrophil count is 0.5 x 10^9/L or lower and who have either a temperature "higher than 38°C" or other signs or symptoms consistent with clinically significant sepsis. — [NICE CG151 recommendations](https://www.nice.org.uk/guidance/CG151/chapter/recommendations)
- NICE CG151 rec 1.1.1.1: give patients and carers written and oral information about neutropenic sepsis, about how and when to contact 24-hour specialist oncology advice, and about how and when to seek emergency care, both before and throughout treatment. — [NICE CG151](https://www.nice.org.uk/guidance/CG151/chapter/recommendations)
- NICE CG151: refer suspected neutropenic sepsis immediately to secondary or tertiary care (1.3.1.2), treat it as an acute medical emergency, and start empiric antibiotics immediately (1.4.1.1). The page footnotes mention a review in November 2019. — [NICE CG151](https://www.nice.org.uk/guidance/CG151/chapter/recommendations)
- ESMO Clinical Practice Guideline: Klastersky J, de Naurois J, Rolston K, et al. "Management of febrile neutropaenia". Ann Oncol 2016;27(suppl 5):v111-v118. The ESMO guideline page lists only this 2016 version, with no later update. The landing page gives only a general definition (fever in a patient with an abnormally low neutrophil count) and no numbers. — [ESMO guideline page](https://www.esmo.org/guidelines/supportive-and-palliative-care/febrile-neutropaenia); [PubMed 27664247](https://pubmed.ncbi.nlm.nih.gov/27664247/)

### Inferences
- Apps serving both US and UK users should not hard-code one clinical definition. The patient alert threshold should be set below the clinical diagnostic threshold, and the treating team should be able to configure it.
- An app cannot know the ANC at home. Warning rules should therefore treat any qualifying fever during the at-risk period as possible neutropenic sepsis. This matches NICE's "suspected" framing and its immediate-referral rule.

### Gaps
- ESMO 2016 numeric definition. I could not read the full text. My recall, which is unverified, is an oral temperature above 38.3 °C, or two consecutive readings above 38.0 °C for 2 hours, with ANC below 0.5 x 10^9/L or expected to fall below it. Check against the Ann Oncol full text before using.
- ASCO/IDSA 2018 ANC cutoff. My recall, which is unverified, is ANC below 1000 cells/µL with a predicted fall to 500 or below, or below 500. The Guideline Central page did not show it. ASCO/IDSA also advises clinicians to tell patients to report fever promptly and gives a time-to-antibiotics target (recalled as within 1 hour of triage). Neither was verified.
- NCCN (Prevention and Treatment of Cancer-Related Infections). I did not access it because it needs a login. My recall, which is unverified, is that it matches the ASCO/IDSA temperature definition. The version as of 2026 is unknown.
- I found no official ASCO/IDSA update after 2018 as of Nov 2026. A newer version may still exist behind the blocked pages.

## 2. Temperature thresholds in patient-facing materials

### Takeaway
UK patient materials (Macmillan, CRUK, and UKONS, which UK hospital helplines use) tell patients to call at **37.5 °C or above, or below 36 °C**. US materials (CDC, American Cancer Society) use **100.4 °F (38 °C)**. None of the official pages I fetched said anything about paracetamol or acetaminophen.

### Cited Findings
- CDC "Watch Out for Fever" (page dated 14 Nov 2024) says to call your doctor immediately for a temperature of 100.4 °F (38 °C) or higher. It says to take your temperature "any time you feel warm, flushed, chilled, or not well." It does not mention acetaminophen, ibuprofen or aspirin. — [CDC fever page](https://www.cdc.gov/cancer-preventing-infections/patients/fever.html)
- CDC "Preventing Infections in Cancer Patients" (dated 25 Aug 2025) says to call right away at 100.4 °F (38 °C) or higher, even in the middle of the night, and calls sepsis a life-threatening emergency. — [CDC patients page](https://www.cdc.gov/cancer-preventing-infections/patients/index.html)
- American Cancer Society, Neutropenia page (revised 4 Dec 2025), says to call your cancer care team or get medical help for any of these: temperature over 100.4 °F, chills or sweating, new or worse confusion, dizziness or recent falls, chest pain, or trouble breathing even at rest. It also lists infection signs: cough, sores, pain or redness near a catheter or drain, painful urination, mouth sores or white patches, sore throat, abdominal or rectal pain, and fast heartbeat. — [ACS neutropenia](https://www.cancer.org/cancer/managing-cancer/side-effects/low-blood-counts/neutropenia.html)
- Macmillan, Sepsis page (reviewed 1 Mar 2022, next review due Mar 2025, marked as under review) says to contact the cancer or haematology team urgently if your temperature is above 37.5 °C (99.5 °F) or below 36 °C (96.8 °F). It also says "Do not delay" and to call the 24-hour helpline "sooner rather than later". Its 999 list is slurred speech or confusion, extreme shivering or muscle pain, no urine in a day, severe breathlessness, feeling the worst you have ever felt, and mottled or discoloured skin. Treatment is usually given within 1 hour of arrival. — [Macmillan sepsis](https://macmillan.org.uk/cancer-information-and-support/impacts-of-cancer/sepsis)
- Cancer Research UK, Sepsis and infection (reviewed 24 Mar 2026, next review 2029) says to call the 24-hour line for 37.5 °C or above, or below 36 °C. Other reasons to call straight away: feeling very unwell, flu-like symptoms, vomiting, green phlegm, sore mouth or throat, urinary changes, two or more loose watery stools in 24 hours, a red or swollen wound or line site, fast heartbeat, dizziness, or new pain. Patients should call even if their temperature is normal but they have symptoms. Its 999/A&E list is the same as Macmillan's, with mottled skin easier to see on palms or inner forearms. — [CRUK sepsis and infection](https://www.cancerresearchuk.org/about-cancer/coping/physically/sepsis-infection-cancer)
- UKONS triage tool v3 treats a normal temperature as 36.0-37.4 °C. For patients on systemic anti-cancer therapy (SACT), 37.5 °C or above, below 36.0 °C, or feeling generally unwell is RED and goes to the neutropenic sepsis pathway. It also warns that patients on analgesia or steroids may not show fever. — [UKONS triage tool poster v3](https://www.ukons.org/site/assets/files/1224/ukons_triage_tool_poster_a3_v3_final.pdf)

### Inferences
- The 37.5 °C UK trigger and the "below 36 °C" trigger should both be in the app. Low temperature is a sepsis sign that US materials leave out.
- Because antipyretics and steroids can mask fever (UKONS), the app should prompt users to log recent paracetamol or steroid use. Any "feeling unwell" or rigor entry should trigger escalation whatever the temperature reads.

### Gaps
- None of the fetched official pages (CDC, ACS, Macmillan, CRUK) contained "do not take paracetamol before calling". That advice seems to come mainly from local NHS trust helpline leaflets, for example [UHL haematology helpline leaflet](https://www.uhleicester.nhs.uk/wp-content/uploads/2025/06/749_052024-Haematology-helpline-leaflet.pdf). I did not verify it. Cite a trust leaflet or the UKONS masking caveat instead of attributing it to national bodies.
- I could not load the NHS.uk neutropenic sepsis page or the Macmillan/CRUK chemotherapy-specific infection pages.
- I did not access the NCCN patient guides.

## 3. UKONS 24-hour triage tool: red, amber and green criteria

### Takeaway
UKONS v3 grades each symptom using CTCAE-style grades. **All green gives self-care advice. One amber needs review within 24 hours. Two or more ambers escalate to red. Red needs face-to-face assessment as soon as possible. Grade 4 or life-threatening features go to 999/ED.** The tool is copyrighted ("cannot be reproduced"), so the app should paraphrase it or license it.

### Cited Findings (all from [UKONS triage tool poster v3](https://www.ukons.org/site/assets/files/1224/ukons_triage_tool_poster_a3_v3_final.pdf), P. Jones et al; no date shown on the poster; the [toolkit manual v3](https://ukons.org/site/assets/files/1224/ukons_triage_toolkit_v3_final.pdf) could not be fetched)
- **Fever on SACT:** 37.5 °C or above, below 36.0 °C, or generally unwell is RED.
- **Chest pain:** any chest pain means stop oral or IV SACT, disconnect infusional SACT, and get urgent ED assessment (999).
- **Breathlessness:** grade 1 is new with moderate exertion, grade 2 is new with minimal exertion, grade 3 is at rest, grade 4 is life-threatening (999).
- **Bleeding/bruising:** mild, self-limiting bleeding or a single bruise is the low grade (consider a full blood count). Bleeding that does not stop, multiple bruises or a large bruise escalates to 999/ED.
- **Confusion/consciousness:** grades run from mild disorientation, to moderate, to severe confusion (999), to unrousable (999). It also prompts staff to consider immune effector cell-associated neurotoxicity (ICANS).
- **Infection:** local signs while well is low grade. Feeling unwell is higher. Severe symptomatic infection, then life-threatening sepsis (999), are the top grades. Rigors ("shivering, chills or shaking episodes") sit under this item.
- **Vomiting (episodes in 24 h):** 1-2 is grade 1, 3-5 grade 2, 6-10 grade 3, more than 10 grade 4.
- **Diarrhoea (stools above baseline per day):** up to 3 is grade 1. 4-6, moderate cramping or night-time stools is grade 2. 7-9, incontinence, severe cramping or mucus/blood is grade 3. More than 10 or grossly bloody is grade 4. Diarrhoea persisting despite antidiarrhoeals, any diarrhoea on immune checkpoint inhibitors (ICIs), and capecitabine patients follow red or drug-specific pathways.
- **Mucositis/oral:** graded by ulcers, pain and ability to eat or drink. Severe grades include minimal intake or reduced urine output.
- **Urinary:** from mild symptoms up to severe (retention, haematuria, severe reduction in output) and little or no output.
- **Other items:** nausea (by intake), anorexia, constipation (24/48/72 h beyond normal; more than 96 h means consider ileus), skin (by % of body surface), pain (back pain means consider metastatic spinal cord compression; pain with swelling means consider clot or cellulitis), neurosensory (consider MSCC or brain metastases), eyes, and fatigue (any fatigue in a patient on ICIs escalates to red).
- **ICI caveat:** treatment-related problems can appear months to years after ICI therapy.
- The poster has **no separate jaundice item**.

### Inferences
- The "2 ambers = red" rule and the drug modifiers (ICI, capecitabine) are important app logic. An app that counts symptoms one at a time will under-escalate.
- The exact amber and red cut-points for each grade (for example, whether grade 2 diarrhoea is amber or red) are in the colour-coded layout, which the text extraction did not keep reliably.

### Gaps
- Exact red/amber assignment by grade for each item. Confirm from the original PDF or the toolkit manual, and check whether a v4 (2024-2026) exists. A children's [CCLG triage 3rd edition 2026](https://www.cclg.org.uk/sites/default/files/2026-06/triage-assessment-3rd-edition-2026-review-date-november-2030.pdf) exists, but it covers paediatrics, which is out of scope.
- Jaundice is not a UKONS item. Source jaundice advice from drug-specific information, for example on hepatotoxicity.

## 4. Lists of symptoms to report immediately vs same day (ASCO and others)

### Takeaway
The official sources I could reach do not give a formal "same day" tier for patients. They use two tiers instead: call the 24-hour team now, or call 999/A&E. The third tier, "review within 24 h" (amber), exists only in the UKONS clinician tool.

### Cited Findings
- CRUK and Macmillan: **Tier A, call the 24-hour line now.** Fever, low temperature, feeling unwell, flu-like symptoms, urinary, chest, skin or line-site infection signs, two or more loose stools in 24 hours, and new pain. **Tier B, call 999/A&E.** Confusion or slurred speech, extreme shivering, no urine in a day, severe breathlessness, feeling you might die, mottled skin. — [CRUK](https://www.cancerresearchuk.org/about-cancer/coping/physically/sepsis-infection-cancer); [Macmillan](https://macmillan.org.uk/cancer-information-and-support/impacts-of-cancer/sepsis)
- ACS: an immediate-call list (fever over 100.4 °F, chills, confusion, dizziness or falls, chest pain, breathing trouble at rest) and a broader list of infection signs to report. — [ACS](https://www.cancer.org/cancer/managing-cancer/side-effects/low-blood-counts/neutropenia.html)
- UKONS: amber items need review within 24 hours, which works as the "same day" tier. — [UKONS v3](https://www.ukons.org/site/assets/files/1224/ukons_triage_tool_poster_a3_v3_final.pdf)

### Inferences
- A three-tier app design that is defensible: (1) 999/emergency, using the CRUK/Macmillan sepsis list plus UKONS chest pain; (2) call the 24-hour oncology line now, using UKONS red; (3) call today or within 24 hours, using UKONS single amber.

### Gaps
- I did not find an ASCO patient-facing (Cancer.Net) immediate vs same-day list; no fetch was attempted within the tool budget.
- NCCN patient guides were not accessed.

## 5. Wording that avoids confusing or frightening patients

### Takeaway
Official sources favour short, direct, action-first wording that does not hedge. Examples are CRUK's "call even if your temperature hasn't changed" and Macmillan's "Do not delay" and "sooner rather than later". They also frame calling early as normal and expected.

### Cited Findings
- Macmillan: "Do not delay – always call your hospital team's 24-hour helpline sooner rather than later"; keep the number on your phone. — [Macmillan](https://macmillan.org.uk/cancer-information-and-support/impacts-of-cancer/sepsis)
- CRUK: "Treating an infection early can stop it becoming a more serious problem." It tells patients to call even when the temperature is normal if they have other symptoms. — [CRUK](https://www.cancerresearchuk.org/about-cancer/coping/physically/sepsis-infection-cancer)
- CDC: take your temperature whenever you feel warm, flushed, chilled or unwell, and call even in the middle of the night. — [CDC](https://www.cdc.gov/cancer-preventing-infections/patients/fever.html); [CDC](https://www.cdc.gov/cancer-preventing-infections/patients/index.html)
- NICE requires information on both "how and when" to contact 24-hour advice and to seek emergency care. Each alert should therefore name the action and who to call. — [NICE CG151](https://www.nice.org.uk/guidance/CG151/chapter/recommendations)

### Inferences
- Show both °C and °F, because sources mix units, and state the threshold as "37.5 °C or higher". Avoid jargon like "neutropenic sepsis" in the alert itself and explain it in a details screen.
- Alerts should say what to do and who to call, not "you may have sepsis". The reassurance messages are that calling early is normal and that a normal temperature does not rule out a problem.

### Gaps
- I found no formal health-literacy or plain-language evaluation of chemotherapy fever alert wording among official sources.
