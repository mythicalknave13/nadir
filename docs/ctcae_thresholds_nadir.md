# Lab-value grading (CTCAE), treatment thresholds and nadir timing in chemotherapy

Note on formatting: separators below use " - " (no em dashes, per user preference). Unit notes: 1/mm3 = 1 cell per microlitre; 1,500/mm3 = 1.5 x10^9/L. Hb 10 g/dL = 100 g/L = 6.2 mmol/L. Glucose 160 mg/dL = 8.9 mmol/L. Mg 1.2 mg/dL = 0.5 mmol/L. Liver and creatinine grades are expressed as multiples of ULN (or baseline), so they are unit-independent; potassium and sodium are given only in mmol/L (mmol/L = mEq/L for these monovalent ions).

## Q1. CTCAE v5.0 and v6.0 grade 1-4 thresholds (and v6.0 status as of 2026)

### Takeaway
CTCAE v6.0 is released and final (document dated 22 July 2025; NCI news item March 2026). It is usable now in non-NCI studies, but NCI CTEP/DCP studies stay on v5.0 until their Rave builds move over (Rave ALS 7.2 was tentatively set for July 2026). The big lab change is in haematology: v6.0 shifts neutrophil grades down one band (an ANC of 1.5 x10^9/L up to LLN is no longer graded) and lowers platelet grade 3/4 cutoffs from 25 to 10 x10^9/L. Hyperglycemia goes back to numeric fasting-glucose cutoffs, and the bilirubin/ALT/AST rules for an abnormal baseline were rewritten. An app should pick one version on purpose and store which version each grade came from.

### Cited Findings

**Status and versions**
- CTCAE v6.0 cover: published 22 July 2025, MedDRA v28.0 - [CTCAE v6.0 PDF (NCI DCTD)](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf)
- NCI news item dated 18 March 2026 says v6.0 was "recently released". It says v6.0 covers grading AEs in patients with abnormal baseline lab values, immunotherapy AEs and refined cardiac AE categories, and that a v5.0 to v6.0 mapping resource exists - [NCI DCTD news, 2026](https://dctd.cancer.gov/about/news-events/news/2026-news/ctcae-updated-version-6)
- v6.0 FAQ (dated 9 Sep 2025): v6.0 is final and ready for immediate use in any study except NCI CTEP or DCP NCORP studies. Existing CTEP/DCP v5.0 studies stay on v5.0 for their whole duration. New CTEP/DCP studies must use v6.0 if their Rave build starts after Rave ALS 7.2, tentatively July 2026 and subject to slippage. CTCAE v7.0 is expected sometime in 2027-2030 - [CTCAE v6 FAQ (NCI)](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6-faq.pdf)
- CTCAE v5.0 publication date: 27 November 2017 - [CTCAE v5.0 PDF (NCI DCTD)](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v5-8x11.pdf)
- General CTCAE convention: ";" means "or", and "-" means that grade is not available - [CTCAE v6.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf)

**Haematology: v5.0 (source: [CTCAE v5.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v5-8x11.pdf))**
- Neutrophil count decreased: G1 <LLN-1500/mm3 (<LLN-1.5 x10^9/L); G2 <1500-1000/mm3 (<1.5-1.0); G3 <1000-500/mm3 (<1.0-0.5); G4 <500/mm3 (<0.5 x10^9/L)
- Platelet count decreased: G1 <LLN-75,000/mm3 (<LLN-75.0 x10^9/L); G2 <75,000-50,000 (<75.0-50.0); G3 <50,000-25,000 (<50.0-25.0); G4 <25,000/mm3 (<25.0 x10^9/L)
- White blood cell decreased: G1 <LLN-3000/mm3 (<LLN-3.0 x10^9/L); G2 <3000-2000 (<3.0-2.0); G3 <2000-1000 (<2.0-1.0); G4 <1000/mm3 (<1.0 x10^9/L)
- Anemia: G1 Hb <LLN-10.0 g/dL (<LLN-6.2 mmol/L; <LLN-100 g/L); G2 <10.0-8.0 g/dL (<6.2-4.9 mmol/L; <100-80 g/L); G3 <8.0 g/dL (<4.9 mmol/L; <80 g/L) or transfusion indicated; G4 life-threatening consequences or urgent intervention indicated (no numeric cutoff)
- Febrile neutropenia: G3 ANC <1000/mm3 with a single temperature >38.3 C (101 F) or a sustained temperature >=38 C (100.4 F) for more than one hour; G4 life-threatening consequences or urgent intervention indicated; no G1/G2

**Haematology: v6.0 (source: [CTCAE v6.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf))**
- Neutrophil count decreased (Investigations, p.170): G1 <1500-1000/mm3 (<1.5-1.0 x10^9/L); G2 <1000-500 (<1.0-0.5); G3 <500-100 (<0.5-0.1); G4 <100/mm3 (<0.1 x10^9/L). An ANC between LLN and 1.5 x10^9/L is not graded.
- Thrombocytopenia (Blood and lymphatic system disorders): G1 <LLN-75,000/mm3 (<LLN-75.0 x10^9/L); G2 <75,000-50,000 (<75.0-50.0); G3 <50,000-10,000 (<50.0-10.0) or transfusion indicated; G4 <10,000/mm3 (<10.0 x10^9/L), life-threatening consequences or urgent intervention indicated. My reading of the PDF did not find a separate "Platelet count decreased" grading row in v6.0; the platelet grades appear under "Thrombocytopenia".
- White blood cell decreased: unchanged from v5.0 (G1 <LLN-3.0; G2 <3.0-2.0; G3 <2.0-1.0; G4 <1.0 x10^9/L)
- Anemia: unchanged from v5.0 (same g/dL, g/L and mmol/L cutoffs)
- Febrile neutropenia: unchanged from v5.0
- Commentary agrees: the 1,000-1,500 ANC band moved from G2 to G1, the old G1 band (1,500 to LLN) is no longer graded, ANC G4 now starts below 100/mm3 (was 500), and platelet G3/G4 cutoffs went from 25,000 to 10,000/mm3, so severity is graded lower overall - [Jordan Gauthier via OncoDaily (social media commentary, secondary)](https://oncodaily.com/voices/jordan-gauthier-433774)
- A peer-reviewed commentary titled "A paradigm shift in neutrophil adverse event grading: Why now?" covers the neutrophil change; search results tie it to Duffy-null-associated neutrophil count. I could not read the full text (PMC returned a CAPTCHA) - [PMC12558435](https://pmc.ncbi.nlm.nih.gov/articles/PMC12558435/)

**Liver: v5.0 (source: [CTCAE v5.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v5-8x11.pdf))**
- Blood bilirubin increased: baseline normal: G1 >ULN-1.5 x ULN; G2 >1.5-3.0 x ULN; G3 >3.0-10.0 x ULN; G4 >10.0 x ULN. Baseline abnormal: G1 >1.0-1.5 x baseline; G2 >1.5-3.0 x baseline; G3 >3.0-10.0 x baseline; G4 >10.0 x baseline
- AST increased: baseline normal: G1 >ULN-3.0 x ULN; G2 >3.0-5.0 x ULN; G3 >5.0-20.0 x ULN; G4 >20.0 x ULN. Baseline abnormal: G1 1.5-3.0 x baseline; G2 >3.0-5.0 x baseline; G3 >5.0-20.0 x baseline; G4 >20.0 x baseline
- ALT increased (v5.0): the ALT row fell outside the PDF excerpt I could retrieve. It is generally known to match AST word for word in v5.0, but I did not re-check it here (see Gaps)

**Liver: v6.0 (source: [CTCAE v6.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf), Investigations p.162)**
- ALT increased (AST "same criteria" as ALT): baseline normal or less than normal: G1 >ULN-3.0 x ULN; G2 >3.0-5.0 x ULN; G3 >5.0-20.0 x ULN; G4 >20.0 x ULN. Baseline >ULN: G1 1.0-1.5 x baseline; G2 >1.5-2.0 x baseline; G3 >2.0-4.0 x baseline "up to 5 x ULN" (wording as extracted); G4 >4.0 x baseline
- Blood bilirubin increased: baseline normal or less than normal: G1 >ULN-1.5 x ULN; G2 >1.5-3.0 x ULN; G3 >3.0-10.0 x ULN; G4 >10.0 x ULN. Baseline >ULN: G1 1.0-1.5 x baseline; G2 >1.5-2.5 x baseline; G3 >2.5-10.0 x baseline; G4 >10.0 x baseline
- Alkaline phosphatase increased (v6.0): G1 ">Baseline and ULN" only; no G2-G4 were extracted (confirm against the PDF)

**Renal: creatinine increased**
- v5.0: G1 >ULN-1.5 x ULN; G2 >1.5-3.0 x baseline or >1.5-3.0 x ULN; G3 >3.0 x baseline or >3.0-6.0 x ULN; G4 >6.0 x ULN - [CTCAE v5.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v5-8x11.pdf)
- v6.0: G1 >ULN-1.5 x ULN; G2 >1.5-3.0 x baseline if baseline is below LLN, or >1.5-3.0 x ULN; G3 >3.0 x baseline if baseline is below LLN, or >3.0-6.0 x ULN; G4 >6.0 x ULN. Navigational note: consider Acute kidney injury - [CTCAE v6.0 PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf)

**Electrolytes and glucose (mmol/L; v5.0 [PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v5-8x11.pdf), v6.0 [PDF](https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf))**
- Hypokalemia (same in v5.0 and v6.0): G1 <LLN-3.0; G2 symptomatic with <LLN-3.0, intervention indicated; G3 <3.0-2.5, hospitalization indicated; G4 <2.5, life-threatening
- Hyperkalemia (same in both): G1 >ULN-5.5; G2 >5.5-6.0, intervention initiated; G3 >6.0-7.0, hospitalization indicated; G4 >7.0, life-threatening
- Hyponatremia: v5.0 G1 <LLN-130; G2 125-129 and asymptomatic; G3 125-129 symptomatic, or 120-124 regardless of symptoms; G4 <120, life-threatening. v6.0 has the same cutoffs written as 125-<130 and 120-<125
- Hypomagnesemia (same in both): G1 <LLN-1.2 mg/dL (<LLN-0.5 mmol/L); G2 <1.2-0.9 mg/dL (<0.5-0.4); G3 <0.9-0.7 mg/dL (<0.4-0.3); G4 <0.7 mg/dL (<0.3 mmol/L), life-threatening
- Hyperglycemia v5.0 (no numbers): G1 abnormal glucose above baseline, no medical intervention; G2 change in daily management for a diabetic, oral agent started, or diabetes workup; G3 insulin started or hospitalization indicated; G4 life-threatening, urgent intervention
- Hyperglycemia v6.0 (numeric): G1 fasting glucose >ULN-160 mg/dL (>ULN-8.9 mmol/L); G2 fasting >160-250 mg/dL (>8.9-13.9 mmol/L); G3 >250-500 mg/dL (>13.9-27.8 mmol/L), hospitalization indicated; G4 >500 mg/dL (>27.8 mmol/L), life-threatening

### Inferences
- For a patient app, v6.0 neutrophil grading gives no alert for an ANC of 1.0-1.5 x10^9/L, but most protocols still defer chemo below 1.5 (see Q2). The app needs two separate layers: a "CTCAE grade" display and a "may affect your next cycle" flag.
- Liver grades depend on the patient's baseline, so the app needs a stored pre-treatment baseline value. Without one it can only use the "baseline normal" (x ULN) branch and should label the result provisional.
- Creatinine and liver grades are multiples of ULN, so the app must take the ULN from each lab report rather than hard-code it, because reference ranges differ between labs.
- K+ and Na+ grade 2 and above partly depend on symptoms or treatment, which a report reader cannot know. The numeric bands are only a floor.
- Grade 4 anaemia has no numeric cutoff; it is defined clinically.

### Gaps
- v5.0 ALT row not directly retrieved (it is believed identical to AST). Confirm in the v5.0 PDF.
- The v6.0 values were pulled from the PDF text by an automated reader. Before shipping, check the ALT/AST G3 "up to 5 x ULN" clause, the creatinine "baseline below LLN" clauses, and whether v6.0 also keeps a "Platelet count decreased" term under Investigations, against the PDF itself (the NCI v5-to-v6 mapping file would help).
- I could not access the full text of the peer-reviewed neutrophil-grading commentary (PMC12558435), so the rationale is not confirmed from a primary source.

## Q2. Minimum counts to proceed with a cycle, and how institutions vary

### Takeaway
The classic default is ANC >=1.5 x10^9/L and platelets >=100 x10^9/L on day 1. Many current protocols are looser and depend on the regimen: ANC >=1.0 with G-CSF support (BC Cancer docetaxel-cyclophosphamide), platelets >=75 (NHS FOLFOX, eviQ revisions). Most oncologists depart from guidance based on treatment intent, so an app should present these as "your team may delay", not as rules.

### Cited Findings
- Cancer Care Ontario general guidance (Appendix 6, revised April 2010): proceed when platelets are >=100 x10^9/L and ANC is >=1.5 x10^9/L; otherwise delay until recovery. Reduce the next cycle by 25% after ANC <0.5 lasting 5-7 days, febrile neutropenia, platelets <25 x10^9/L, or bleeding. Regimen-specific guidance overrides this - [CCO Appendix 6](https://www.cancercareontario.ca/sites/ccocancercare/files/assets/CCODoseModificationAppendix6.pdf)
- CCO carboplatin-paclitaxel (ovarian) regimen monograph (June 2021): do not start a new cycle until ANC is >=1.5 and platelets >=100 x10^9/L and non-haematological toxicity is grade 2 or lower. Hold and reduce carboplatin by 1 AUC after ANC <0.5 for >=7 days, febrile neutropenia, or platelets <25. Hepatic rows (e.g. bilirubin >4 x ULN or AST/ALT >=10 x ULN: omit or weigh risk-benefit) and carboplatin stopped at CrCl <20 mL/min - [CCO CRBPPACL](https://www.cancercareontario.ca/system/files_force/CRBPPACL_GY_OV_A.pdf?download=1)
- CCO docetaxel drug monograph: before each dose, ANC >=1.5 and platelets >=100 x10^9/L. Baseline neutrophils <1.5 is a contraindication. Do not give if bilirubin >ULN - [CCO docetaxel monograph](https://cancercareontario.ca/drugformulary/drugs/monograph/43751)
- BC Cancer BRAJDC (adjuvant docetaxel-cyclophosphamide with G-CSF; revised 1 June 2026): full dose if ANC >=1.0 and platelets >=100 x10^9/L. If ANC <1.0 or platelets <100, delay 1 week. A platelet-driven delay leads to a 75% dose when restarted. After febrile neutropenia: 75%, then 50%, then stop. Hepatic: 100% dose if ALP <2.5 x ULN and AST/ALT <=1.5 x ULN; 75% at ALP 2.5-5 x ULN with AST/ALT 1.6-5 x ULN; discuss if >5 x ULN - [BC Cancer BRAJDC protocol](https://www.bccancer.bc.ca/chemotherapy-protocols-site/Documents/Breast/BRAJDC_Protocol.pdf)
- University Hospital Southampton NHS FOLFOX SOP (v1.4, Nov 2020): defer if neutrophils <1.5 x10^9/L or platelets <75 x10^9/L. Consider transfusion if anaemia is symptomatic or Hb <8 g/dL (80 g/L). 5-FU contraindicated if bilirubin >85 micromol/L (about 5 mg/dL) or AST/ALT >180 units. Reduce oxaliplatin if CrCl <20 mL/min - [UHS FOLFOX SOP](https://www.uhs.nhs.uk/Media/UHS-website-2019/Docs/Chemotherapy-SOPs1/Colorectal/Fluorouracil-FolinicAcid-Oxaliplatin.pdf)
- eviQ (Australia): the original default was to delay or reduce at neutrophils <1.5 or platelets <100 x10^9/L. From mid-2018 the platelet cutoff dropped to 75 for curative protocols, and to neutrophils 1.0 and platelets 75 for palliative protocols, with advice to follow local guidance and to continue treatment in clinically well patients. In a survey of 153 Australian medical oncologists, 67% did not follow eviQ's haematological dose-modification guidance, mostly calling it overly conservative (48%). At ANC <1.5, 36% would delay palliative treatment but only 8% curative treatment. Nearly all would delay at ANC <1.0 (97% palliative, 94% curative) or platelets <75 (98%) - [The Limbic report on the survey](https://thelimbic.com/?p=229772); survey record: [Flinders University](https://researchnow.flinders.edu.au/en/publications/dose-modification-for-haematological-toxicity-a-survey-of-austral/)
- Carboplatin label summary (PDR): do not repeat courses until leukocyte, neutrophil and platelet counts recover. Platelets <50,000/mm3 or ANC <500/mm3 lead to dose reduction - [PDR carboplatin](https://www.pdr.net/drug-summary/Carboplatin-carboplatin-1537?hsLang=en)
- Expert commentary on carboplatin-paclitaxel says some clinicians re-dose with ANC <1,000/microL if platelets have recovered and ANC plus monocytes total at least 1,000 (expert opinion, wording ambiguous) - [Cancer Network](https://www.cancernetwork.com/view/carboplatinpaclitaxel-induction-ovarian-cancer-finer-points)

### Inferences
- A sensible app design is three tiers. Info: CTCAE G1 or a value just below a common proceed threshold. "Treatment may be delayed - your team will decide": ANC <1.5 or platelets <100 (or <75), shown as regimen-dependent. Urgent contact: ANC <0.5 or <1.0 with any fever >=38 C, platelets <20-25 with bleeding, K+ >6.0 or <3.0, Na+ <125.
- The app should not tell patients they "cannot" have chemo. Thresholds differ by regimen, by intent (curative vs palliative) and by G-CSF use.

### Gaps
- I did not retrieve eviQ's own protocol pages (eviq.org.au), so eviQ's thresholds come from a news report of the survey, not the primary page.
- I did not retrieve NHS regional network protocols beyond one Trust (Southampton). NHS thresholds vary by network and regimen (75 vs 100 for platelets, 1.0 vs 1.5 for ANC).
- Pre-cycle thresholds for AC, CHOP and gemcitabine were not retrieved in this session.

## Q3. Nadir timing and count recovery for common regimens

### Takeaway
Firm sourced figures from this session: the ANC nadir under G-CSF-supported TAC is around day 6-7, and weekly or low-dose paclitaxel nadirs at about day 11 +/-1. Carboplatin thrombocytopenia starts after day 14 and is cumulative. The general "nadir 7-14 days, recovery by about day 21" rule is widely used, but I did not retrieve a primary source for it, and I found no sourced nadir days for AC, FOLFOX, CHOP or gemcitabine.

### Cited Findings
- G-CSF-supported TAC (docetaxel, doxorubicin, cyclophosphamide) in breast cancer: ANC fell on day 6 and bottomed out on day 7 (about 66% of cycles nadired on day 7, 29% on day 6). Mean grade 3-4 neutropenia lasted 2.4 days. Another study found mean time to nadir of 6.2-6.3 days and recovery about 1.7-1.9 days after nadir (Lee 2018; Waller 2019, as summarised in an industry-sponsored brief) - [AJMC clinical brief, Oct 2021](https://www.ajmc.com/formulary/chemotherapy-induced-neutropenia/AJMC_AJP1152_BeyondSpring_ClinicalBrief_100621_WEB.pdf)
- Paclitaxel <=100 mg/m2 (weekly-type dosing): counts usually nadir on day 11 +/-1, and the effect is transient. Carboplatin thrombocytopenia is dose-limiting, usually appears after day 14, and is predictably cumulative - [Cancer Network, carboplatin/paclitaxel finer points](https://www.cancernetwork.com/view/carboplatinpaclitaxel-induction-ovarian-cancer-finer-points)
- Carboplatin myelosuppression is "delayed" in onset. For ovarian dosing, doses are adjusted to the lowest post-treatment platelet or neutrophil count on weekly counts - [PDR carboplatin](https://www.pdr.net/drug-summary/Carboplatin-carboplatin-1537?hsLang=en)
- Docetaxel neutropenia is reversible and not cumulative - [CCO docetaxel monograph](https://cancercareontario.ca/drugformulary/drugs/monograph/43751)
- BC Cancer notes that filgrastim should not be stopped before the predicted chemotherapy nadir. G-CSF starts on day 3 (pegfilgrastim day 3) in docetaxel-cyclophosphamide given every 21 days - [BC Cancer BRAJDC](https://www.bccancer.bc.ca/chemotherapy-protocols-site/Documents/Breast/BRAJDC_Protocol.pdf)
- Same-day versus next-day pegfilgrastim changes the ANC curve ("earlier, deeper, longer" with same-day dosing). Grade 4 neutropenia lasted about 1-2.6 days in TAC and R-CHOP-type regimens - [Burris et al., J Oncol Pract 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2868638)

### Inferences
- An app can set a "nadir watch window" of roughly day 7-14 after each 2-3-weekly cycle, warning that fever in this window is most dangerous. With G-CSF prophylaxis the nadir may come earlier (about day 6-7) and be brief.
- For carboplatin, platelet risk sits later (after day 14 and up to the next cycle) and builds up over cycles. Platelet warnings should look at the trend across cycles.
- For weekly paclitaxel and other weekly regimens, nadir and the next dose overlap. Day-of-treatment counts matter more than a nadir window.

### Gaps
- No primary source retrieved for the general "nadir 7-14 days, recovery by days 21-28" rule. Look for it in a peer-reviewed myelosuppression review or a BC Cancer/eviQ patient information page.
- No sourced nadir days found for AC (doxorubicin-cyclophosphamide), 3-weekly docetaxel monotherapy, FOLFOX (5-FU/oxaliplatin), CHOP or gemcitabine. Commonly cited label figures (e.g. docetaxel median nadir about day 7-8; carboplatin platelet nadir around day 21 with recovery around day 28-30; doxorubicin nadir about day 10-14) are from memory and were NOT verified in this session. Do not use them without checking the FDA/EMA labels (e.g. via DailyMed) or BC Cancer Drug Manual monographs.
- Lymphoma and haematological malignancy regimens and dose-dense schedules were not examined.
