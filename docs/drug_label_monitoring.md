# Official label lab-monitoring recommendations for 16 common anticancer drugs

Scope: US FDA prescribing information (accessdata.fda.gov PDFs or DailyMed SPL pages). Each label was fetched and read for this note on 2026-11-27. Where a revision date is given, it is the "Revised:" date printed in the label. Several archived FDA PDFs carry the notice "may not be the latest approved by FDA". These are flagged, and the app team should re-check the current DailyMed version before shipping. EMC (UK SmPC) and CDSCO were NOT checked because of time and tool limits (see Gaps).

## Per drug: which lab tests the label recommends, and when

### Takeaway
Almost every cytotoxic label asks for blood counts before each cycle or dose. They differ on liver tests, kidney function and electrolytes. The two PD-1 inhibitors (pembrolizumab, nivolumab) ask for liver enzymes, creatinine and thyroid function "at baseline and periodically". They do not ask for a blood count before every dose. Only a few labels give a fixed calendar interval: imatinib (weekly, then every two weeks, then every 2-3 months for CBC; monthly for LFTs), fluorouracil weekly regimens, and high-dose methotrexate (daily).

### Cited Findings

**Cisplatin** (label revised 09/2021, archived FDA PDF, may not be latest). Boxed warning covers nephrotoxicity and myelosuppression: "monitor renal function and electrolytes" and "Monitor blood counts." Measure serum creatinine, BUN, CrCl and electrolytes (magnesium is named) before starting, then as clinically indicated. Renal toxicity typically starts in the second week after a dose. Standard hematologic tests are due before starting and before each later course. Audiometry is also recommended. No liver-test schedule. — [FDA label 018057s092](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/018057s092lbl.pdf)

**Carboplatin** (generic DailyMed label, revised 10/2018, old non-PLR format). Labels say peripheral blood counts "should be frequently monitored." Courses should not be repeated until neutrophils are at least 2,000 and platelets at least 100,000. CrCl is called "the most sensitive measure of kidney function." The label gives no electrolyte or liver schedule. — [DailyMed carboplatin setid 2ccca2f5](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=2ccca2f5-518d-438c-8e62-5b1bcf2005b7)

**Oxaliplatin** (revised 10/2024). The boxed warning covers hypersensitivity/anaphylaxis only. Check CBC and liver function tests at baseline and before each later cycle. Delay dosing until neutrophils are at least 1.5 x10^9/L and platelets at least 75 x10^9/L. Correct electrolyte abnormalities before starting and periodically. Monitor ECG in QT-risk patients. Monitor INR more often with oral anticoagulants. — [FDA label 022160s016](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/022160s016lbl.pdf)

**Methotrexate injection** (revised 05/2025). The boxed warning says to "Closely monitor for infections and adverse reactions of the bone marrow, kidneys, liver, nervous system" (it also lists GI tract, lungs and skin). Check blood counts at baseline and periodically. Assess LFTs before starting and monitor during treatment. With high-dose regimens, check serum creatinine and electrolytes at baseline and at least daily, plus methotrexate concentrations at least daily. — [FDA label 011719s142](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/011719s142lbl.pdf)

**Capecitabine (XELODA)** (revised 2/2026). Boxed warnings: DPD deficiency, and bleeding with warfarin or other vitamin K antagonists ("Monitor INR more frequently"). Test for DPYD variants before starting unless treatment is urgent. Check CBC at baseline and before each cycle; not recommended if neutrophils are below 1.5 x10^9/L or platelets below 100 x10^9/L. Check renal function at baseline and as clinically indicated. Hyperbilirubinemia leads to withholding or dose reduction. — [DailyMed XELODA setid e702d84d](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e702d84d-7162-4751-bf37-d724cc7e45a5&audience=professional)

**Fluorouracil injection** (revised 07/2016, archived FDA PDF). No boxed warning. "Obtain complete blood counts prior to each treatment cycle, weekly if administered on a weekly or similar schedule." Neutrophil nadir is day 9-14. Monitor INR closely with warfarin. This label does not require DPD testing before treatment (unlike the 2026 capecitabine label). — [FDA label 012209s040](https://www.accessdata.fda.gov/drugsatfda_docs/label/2016/012209s040lbl.pdf)

**Doxorubicin** (revised 12/2019, archived FDA PDF). Boxed warning: cardiomyopathy, extravasation, severe myelosuppression, secondary AML/MDS. Check CBC before each treatment (nadir day 10-14). Check ALT, AST, alkaline phosphatase and bilirubin before and during therapy. Assess LVEF before, during and after treatment, more often once the cumulative dose passes 300 mg/m2. Check creatinine, uric acid, K, Ca and phosphate after first treatment for tumor lysis. — [FDA label 050467s076](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/050467s076lbl.pdf)

**Paclitaxel (conventional)** (revised 09/2024; DailyMed listing updated 01/2026). Boxed warning: do not give if baseline neutrophils are below 1,500/mm3 (solid tumors) or below 1,000/mm3 (AIDS-related Kaposi sarcoma). "Frequent peripheral blood cell counts" are recommended. Do not repeat a course until neutrophils are at least 1,500 and platelets at least 100,000. — [DailyMed paclitaxel setid a1eb16b4](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a1eb16b4-285b-4e81-9c4e-1244d4a52af8)

**Docetaxel** (revised 09/2023, 505(b)(2) docetaxel injection label). Boxed warning: avoid if bilirubin is above ULN, or if AST/ALT is above 1.5x ULN together with alkaline phosphatase above 2.5x ULN. Do not give if neutrophils are below 1,500/mm3. "Measure bilirubin, AST or ALT, and alkaline phosphatase prior to each cycle." "Monitor blood counts frequently." — [FDA label 201525s024](https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/201525s024lbl.pdf)

**Gemcitabine** (revised 6/2019, archived FDA PDF). No boxed warning. Get a CBC with differential and platelets before each dose. Assess renal function and hepatic function before starting and periodically. Permanently stop for HUS, severe renal impairment or severe hepatotoxicity. — [FDA label 200795Orig1s010](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/200795Orig1s010lbl.pdf)

**Irinotecan (CAMPTOSAR)** (revised 1/2022). Boxed warning: late diarrhea and severe myelosuppression. Start a new cycle only once granulocytes are at least 1,500/mm3 and platelets at least 100,000/mm3. In practice this means a blood count before each cycle, though the fetched text set no explicit "CBC before each dose" sentence. Consider UGT1A1 *28/*6 genotyping. Baseline bilirubin affects neutropenia risk. — [FDA label 020571Orig1s053](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/020571Orig1s053lbl.pdf)

**Cyclophosphamide** (revised 9/2024). No boxed warning. "Monitoring of complete blood counts is essential." Do not give if neutrophils are at or below 1,500/mm3 and platelets below 50,000/mm3. Check urinary sediment regularly for red cells (hemorrhagic cystitis). Hyponatremia and hepatic veno-occlusive disease are warned of, but no lab schedule is given. — [FDA label 012142Orig1s116](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/012142Orig1s116lbl.pdf)

**Etoposide (label read: ETOPOPHOS, etoposide phosphate)** (revised 7/2026). No boxed warning in the fetched text. "Obtain complete blood counts prior to each cycle... and more frequently as clinically indicated." No count thresholds and no liver monitoring are given. — [FDA label 020457s020](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/020457s020lbl.pdf). The plain etoposide injection generics (for example [DailyMed setid 4f850eb2](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4f850eb2-3542-43a0-90e8-bb37fa05cf15)) were found in search but not read.

**Imatinib (GLEEVEC)** (revised 7/2026). No boxed warning. CBC weekly for the first month, every two weeks in the second month, then periodically (for example every 2-3 months). LFTs (transaminases, bilirubin, alkaline phosphatase) before starting and monthly, or as clinically indicated. Check renal function before starting and during therapy. Monitor TSH in patients who have had a thyroidectomy and take levothyroxine. Monitor growth in children. — [DailyMed GLEEVEC setid 211ef2da](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=211ef2da-2868-4a77-8055-1cb2cd78e24b&type=display)

**Pembrolizumab (KEYTRUDA)** (revised 02/2026). No boxed warning. "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment." Monitor for hyperglycemia. In neoadjuvant TNBC, check blood cortisol at baseline, before surgery, and as indicated. No "before each dose" requirement. — [FDA label 125514Orig1s186](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514Orig1s186lbl.pdf)

**Nivolumab (OPDIVO)** (revised 8/2026). No boxed warning. Same wording: "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment." Monitor for hyperglycemia. No "before each dose" requirement. — [FDA label 125554s138](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125554s138lbl.pdf)

### Inferences
- A practical rule set for the app: (a) a CBC before every cycle or dose for all 14 cytotoxic/targeted agents. Imatinib instead follows a time-based schedule. (b) LFTs before every cycle for docetaxel and oxaliplatin; "before/during" for doxorubicin and methotrexate; monthly for imatinib; "periodically" for gemcitabine and the PD-1 inhibitors. (c) Renal function and electrolytes before each course for cisplatin. (d) TSH/thyroid tests for pembrolizumab and nivolumab, and for imatinib only in thyroidectomy patients. (e) INR for capecitabine, fluorouracil and oxaliplatin, but only when the patient also takes warfarin or another anticoagulant.
- "Periodically" and "as clinically indicated" are not intervals. The app should let the care team set the frequency rather than hard-code one.
- Count thresholds for treatment (for example ANC at least 1,500) are clinical decision rules. They suit a "this result should be reviewed by your team" prompt, not automated advice.

### Gaps
- Labels were not checked against EMC SmPCs or CDSCO. EU/UK wording can differ (for example, EU 5-FU/capecitabine SmPCs have required DPD testing before treatment since 2020). Not verified here.
- Carboplatin, etoposide and fluorouracil generic labels exist in many manufacturer versions. Only one version of each was read.
- Irinotecan: the fetched text did not show an explicit "monitor CBC before each dose" sentence. It may be elsewhere in the 2022 label (Section 5.2) but was not confirmed.

## Which drugs require dose adjustment based on liver or kidney values

### Takeaway
Kidney function changes dosing for cisplatin, carboplatin (dose calculated from GFR), oxaliplatin (CrCl below 30), methotrexate, capecitabine (CrCl 30-50 means 25% reduction), etoposide phosphate (CrCl 15-50) and imatinib. Liver values change dosing for docetaxel, doxorubicin (bilirubin bands), paclitaxel, irinotecan (no dose recommended if bilirubin is above 2 mg/dL), methotrexate and imatinib. For the PD-1 inhibitors, liver and kidney lab results trigger withholding or stopping for immune-mediated toxicity, not a change to the starting dose.

### Cited Findings
- Cisplatin: "Consider alternative treatments or reduce the dose... for patients with baseline renal impairment." No hepatic adjustment is stated. — [FDA cisplatin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/018057s092lbl.pdf)
- Carboplatin: CrCl below 60 mL/min raises the risk of severe marrow suppression. The dose is lowered for CrCl 41-59 and 16-40, and the label has no data below 15. The Calvert formula uses GFR. — [DailyMed carboplatin](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=2ccca2f5-518d-438c-8e62-5b1bcf2005b7)
- Oxaliplatin: dose is reduced for CrCl below 30 mL/min. No reduction for CrCl 30-79. The fetched text had no hepatic dose adjustment. — [FDA oxaliplatin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/022160s016lbl.pdf)
- Methotrexate: renal impairment is defined as CrCl below 90 mL/min (Cockcroft-Gault). Consider reducing or stopping in renal or hepatic impairment. Avoid in chronic liver disease unless the benefit outweighs the risk. — [FDA methotrexate](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/011719s142lbl.pdf)
- Capecitabine: 25% reduction for CrCl 30-50 mL/min. No established dose below 30. Monitor more closely in hepatic impairment. — [DailyMed XELODA](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e702d84d-7162-4751-bf37-d724cc7e45a5&audience=professional)
- Fluorouracil: no renal or hepatic dosing statements found. — [FDA 5-FU](https://www.accessdata.fda.gov/drugsatfda_docs/label/2016/012209s040lbl.pdf)
- Doxorubicin: dose is set by total bilirubin: 1.2-3 mg/dL means 50% reduction, 3.1-5 means 75% reduction, above 5 means do not give. Contraindicated in Child-Pugh C or bilirubin above 5 mg/dL. — [FDA doxorubicin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/050467s076lbl.pdf)
- Paclitaxel: the first-course dose is adjusted for hepatic impairment (label Table 17; bilirubin above 2x ULN is mentioned). Renal effects have not been studied. — [DailyMed paclitaxel](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a1eb16b4-285b-4e81-9c4e-1244d4a52af8)
- Docetaxel: avoid at the bilirubin and transaminase thresholds above. Reduce 20% for moderate elevations. Stop if AST/ALT is above 5x ULN and/or alkaline phosphatase above 5x ULN. — [FDA docetaxel](https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/201525s024lbl.pdf)
- Gemcitabine: no studies in renal or hepatic impairment. Stop permanently for HUS, severe renal impairment or severe hepatotoxicity. — [FDA gemcitabine](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/200795Orig1s010lbl.pdf)
- Irinotecan: "Dosing for patients with bilirubin >2 mg/dL cannot be recommended." Consider a lower starting dose for UGT1A1*28/*6 homozygotes. Not recommended on dialysis. — [FDA CAMPTOSAR](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/020571Orig1s053lbl.pdf)
- Cyclophosphamide: monitor in severe renal impairment (CrCl 10-24) and severe hepatic impairment (bilirubin above 3x ULN). The label gives no numeric dose change. — [FDA cyclophosphamide](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/012142Orig1s116lbl.pdf)
- Etoposide phosphate: give 75% of the dose at CrCl 15-50 mL/min. Consider a further reduction below 15. — [FDA ETOPOPHOS](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/020457s020lbl.pdf)
- Imatinib: 25% reduction in severe hepatic impairment. 50% starting-dose reduction at CrCl 20-39. No more than 600 mg at CrCl 40-59. Withhold if bilirubin is above 3x ULN or transaminases above 5x ULN. — [DailyMed GLEEVEC](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=211ef2da-2868-4a77-8055-1cb2cd78e24b&type=display)
- Pembrolizumab: withhold for AST/ALT above 3-8x ULN or bilirubin above 1.5-3x ULN. Stop for AST/ALT above 8x ULN or bilirubin above 3x ULN. Withhold for grade 2-3 creatinine rise and stop for grade 4. "No dose reduction for KEYTRUDA is recommended." — [FDA KEYTRUDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514Orig1s186lbl.pdf)
- Nivolumab: similar withhold/stop thresholds (AST/ALT above 3 to 8x ULN or bilirubin above 1.5 to 3x ULN as a single agent; different with ipilimumab, cabozantinib or AVD). Same creatinine rules. — [FDA OPDIVO](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125554s138lbl.pdf)

### Inferences
- The app should mark creatinine/CrCl as "dose-relevant" for cisplatin, carboplatin, oxaliplatin, methotrexate, capecitabine, etoposide and imatinib. It should mark bilirubin/transaminases as "dose-relevant" for docetaxel, doxorubicin, paclitaxel, irinotecan, methotrexate and imatinib. A missing pre-cycle result for these drugs is a stronger reminder case.

### Gaps
- Paclitaxel Table 17 (hepatic dose bands, including AST thresholds) is an image and could not be read.
- For pembrolizumab and nivolumab, sections 8.6/8.7 (renal/hepatic impairment) were beyond the fetched part of the label. Whether "no starting-dose adjustment" applies to mild/moderate impairment was not confirmed here.
- Oxaliplatin hepatic impairment section (8.7) was not in the fetched text.

## Boxed warnings related to organ toxicity

### Takeaway
Organ-toxicity boxed warnings in the labels read are: cisplatin (nephrotoxicity, myelosuppression, neuropathy), docetaxel (hepatic impairment, neutropenia), doxorubicin (cardiomyopathy, myelosuppression), paclitaxel (neutropenia thresholds), irinotecan (diarrhea, myelosuppression), carboplatin (bone marrow suppression), capecitabine (DPD deficiency; INR/bleeding with warfarin) and methotrexate (bone marrow, kidney, liver and other toxicities). No boxed warning was found for fluorouracil (2016 label), gemcitabine, cyclophosphamide, etoposide phosphate, imatinib, pembrolizumab or nivolumab. Oxaliplatin's boxed warning is anaphylaxis only.

### Cited Findings
- Cisplatin boxed warning: nephrotoxicity ("monitor renal function and electrolytes"), peripheral neuropathy, nausea/vomiting, myelosuppression ("Monitor blood counts"). — [FDA cisplatin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/018057s092lbl.pdf)
- Methotrexate boxed warning (2025): embryo-fetal toxicity, hypersensitivity, benzyl alcohol toxicity, and serious adverse reactions of the bone marrow, kidneys, liver, nervous system, GI tract, lungs and skin. — [FDA methotrexate](https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/011719s142lbl.pdf)
- Docetaxel boxed warning: hepatic impairment thresholds (bilirubin above ULN; AST/ALT above 1.5x ULN with alkaline phosphatase above 2.5x ULN) raise the risk of severe neutropenia and toxic death. Do not give if neutrophils are below 1,500/mm3. — [FDA docetaxel](https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/201525s024lbl.pdf)
- Doxorubicin boxed warning: cardiomyopathy, extravasation, severe myelosuppression, secondary malignancy. — [FDA doxorubicin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/050467s076lbl.pdf)
- Paclitaxel boxed warning: neutrophil thresholds of 1,500/mm3 (solid tumors) and 1,000/mm3 (Kaposi sarcoma). — [DailyMed paclitaxel](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a1eb16b4-285b-4e81-9c4e-1244d4a52af8)
- Irinotecan boxed warning: late diarrhea and severe myelosuppression. — [FDA CAMPTOSAR](https://www.accessdata.fda.gov/drugsatfda_docs/label/2022/020571Orig1s053lbl.pdf)
- Carboplatin "WARNING" section (old format): dose-related bone marrow suppression, anaphylactic-like reactions. — [DailyMed carboplatin](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=2ccca2f5-518d-438c-8e62-5b1bcf2005b7)
- Capecitabine boxed warnings: DPD deficiency; bleeding with vitamin K antagonists (monitor INR). — [DailyMed XELODA](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e702d84d-7162-4751-bf37-d724cc7e45a5&audience=professional)
- Oxaliplatin boxed warning: hypersensitivity/anaphylaxis only. — [FDA oxaliplatin](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/022160s016lbl.pdf)
- No boxed warning appeared in the fetched text for fluorouracil ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2016/012209s040lbl.pdf)), gemcitabine ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/200795Orig1s010lbl.pdf)), cyclophosphamide ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/012142Orig1s116lbl.pdf)), ETOPOPHOS ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/020457s020lbl.pdf)), GLEEVEC ([DailyMed](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=211ef2da-2868-4a77-8055-1cb2cd78e24b&type=display)), KEYTRUDA ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125514Orig1s186lbl.pdf)) or OPDIVO ([FDA](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125554s138lbl.pdf)).

### Inferences
- Older generic labels for etoposide injection (non-phosphate) and fluorouracil carry a boxed warning in the classic "WARNINGS" format in some versions. The "no boxed warning" findings above apply only to the specific label versions read.

### Gaps
- Plain etoposide injection generic labels were not read, so their boxed-warning status is unconfirmed.
- Methotrexate oral tablet labels (for example Trexall/Xatmep) may word their boxed warning and monitoring intervals differently. Only the injection label was read.
