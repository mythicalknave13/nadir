// Red-flag engine. FIXED RULES, NOT AI: the model only reads and explains; these rules decide warnings.
// All thresholds live in RULES_CONFIG so they can be reviewed, cited and updated via Remote Config.
// Wording principles: one clear action per message, no jargon in the headline, never alarm on trends alone.

import { BY_ID, type Panel } from './dictionary';
import type { LabRow } from './parser';
import { findDrug, PANEL_LABEL } from './drugs';
import type { CycleInfo } from './calendar';
import { ratingWarnings } from './symptomSpec';

export type Level = 'call_now' | 'today' | 'watch' | 'next_visit' | 'info';

export const LEVEL_LABEL: Record<Level, string> = {
  call_now: 'Call your cancer care team now',
  today: 'Contact your care team today',
  watch: 'Watch closely',
  next_visit: 'Mention at your next visit',
  info: 'For your information',
};

export interface Warning {
  id: string;
  level: Level;
  title: string;      // short, plain
  detail: string;     // one or two sentences, what it means + what to do
  source: string;     // citation key shown as "Source"
  related?: string[]; // analyte ids or symptom ids
  watchFor?: string[]; // 'watch' level: the signs that mean call straight away
}

export const RULES_CONFIG = {
  feverC: 37.5,          // call now. Macmillan and CRUK patient advice: 37.5 °C or higher. A care team can set its own number in Plan.
  recheckLowC: 37.5,     // only matters if the team's number is higher: between 37.5 and that number we ask for a recheck
  lowTempC: 36.0,        // below 36 °C: call straight away (Macmillan, CRUK)
  ancSevere: 500,        // cells/µL; CTCAE v5 grade 4 / v6 grade 3; NICE CG151 neutropenic sepsis cut-off
  ancLow: 1000,
  pltVeryLow: 25000,     // CTCAE v5 grade 4 / v6 grade 3
  pltLow: 50000,
  hbVeryLow: 7.0,        // g/dL
  hbLow: 8.0,
  kLow: 3.0, kHigh: 6.0, // mmol/L
  naLow: 125, naHigh: 155,
  mgLow: 0.9,            // mg/dL
  biliTodayXULN: 3, biliWatchXULN: 1.5,
  transTodayXULN: 5, transWatchXULN: 3,
  creatTodayXULN: 1.5,
  preChemoAnc: 1500,     // common minimum to proceed; teams vary
  preChemoPlt: 100000,
  glucoseHigh: 250,      // mg/dL; CTCAE v6 grade 3 (fasting)
  sources: {
    fever: 'Macmillan and Cancer Research UK patient advice (37.5 °C or higher, or below 36 °C); NICE CG151',
    ctcae: 'NCI CTCAE v6.0 (2025) lab grading',
    preChemo: 'Cancer Care Ontario and drug-label thresholds (ANC 1,500, platelets 100,000); teams vary',
    triage: 'Cancer Research UK and Macmillan patient advice',
    label: 'FDA prescribing information (DailyMed)',
  },
};

const C = RULES_CONFIG;
const S = C.sources;

export interface SymptomEntry {
  tempC?: number;
  chills?: boolean;
  bleeding?: boolean;         // bleeding that won't stop, black stools, blood in urine
  breathless?: boolean;       // or chest pain
  confused?: boolean;
  jaundice?: boolean;         // yellow eyes or skin
  darkUrine?: boolean;
  lessUrine?: boolean;
  swelling?: boolean;
  vomitingNoFluids?: boolean; // can't keep fluids down
  diarrhoea4plus?: boolean;   // 4+ more than usual in a day
  mouthSoresCantEat?: boolean;
  rightRibPain?: boolean;
  unwell?: boolean;           // feel generally unwell / flu-like even without fever
  noUrineDay?: boolean;       // no urine in a day
  feverMedsTaken?: boolean;   // paracetamol/ibuprofen/steroids in last 6h can hide a fever
  ratings?: Record<string, number>;   // everyday questions (symptomSpec.ts), 0 = none
  extras?: Record<string, boolean>;   // yes/no follow-ups to those questions
  weightKg?: number;
}

/** The care team's own "call us at" temperature, set in Plan. Never above 38 °C. */
export function setTeamFever(c?: number) {
  RULES_CONFIG.feverC = c && c >= 37 && c <= 38 ? c : 37.5;
}

export function symptomWarnings(s: SymptomEntry, ci: CycleInfo | null, drugs: string[] = []): Warning[] {
  const w: Warning[] = [];
  if (s.tempC !== undefined && s.tempC >= C.feverC) {
    w.push({ id: 'fever', level: 'call_now', source: S.fever, related: ['anc'],
      title: `Temperature ${s.tempC.toFixed(1)}°C during chemo`,
      detail: `A temperature of ${C.feverC.toFixed(1)}°C or more during chemotherapy needs to be checked straight away, even if you feel well. Call your 24-hour advice line now. Don't wait to see if it settles.` });
  } else if (s.tempC !== undefined && s.tempC >= C.recheckLowC) {
    w.push({ id: 'temp_recheck', level: s.unwell || s.chills ? 'call_now' : 'today', source: S.fever,
      title: `Temperature ${s.tempC.toFixed(1)}°C`,
      detail: s.unwell || s.chills ? 'A raised temperature while feeling unwell during chemo needs checking now. Call your care team.'
        : `Your team's number is ${C.feverC.toFixed(1)}°C. Macmillan and Cancer Research UK advise calling at 37.5°C, so check again within the hour and call if it stays up, or if you feel unwell or shivery.` });
  } else if (s.tempC !== undefined && s.tempC < C.lowTempC) {
    w.push({ id: 'temp_low', level: 'call_now', source: S.fever, title: `Temperature ${s.tempC.toFixed(1)}°C`,
      detail: 'Macmillan and Cancer Research UK advise calling straight away if your temperature drops below 36°C during chemo. Check the thermometer reading, then call your 24-hour advice line.' });
  }
  if (s.feverMedsTaken && s.tempC !== undefined && s.tempC < C.feverC) {
    w.push({ id: 'masked', level: 'info', source: S.triage, title: 'Paracetamol or steroids taken recently',
      detail: 'These can hide a fever. If you feel unwell, call your care team even if your temperature looks normal.' });
  }
  if (s.unwell && !w.some(x => x.level === 'call_now')) w.push({ id: 'unwell', level: 'call_now', source: S.triage, title: 'Feeling generally unwell',
    detail: 'Feeling suddenly unwell during chemo can be a sign of infection, even with a normal temperature. Call your care team now.' });
  if (s.noUrineDay) w.push({ id: 'no_urine', level: 'call_now', source: S.triage, title: 'No urine for a day',
    detail: 'Call your care team now. If you also feel very unwell, go to the nearest emergency department.' });
  if (s.chills) w.push({ id: 'chills', level: 'call_now', source: S.triage, title: 'Shivering or chills', detail: 'Shivering can be a sign of infection during chemo. Call your care team now.' });
  if (s.bleeding) w.push({ id: 'bleeding', level: 'call_now', source: S.triage, related: ['plt'], title: 'Bleeding', detail: 'Bleeding that won\'t stop, black stools or blood in urine needs checking now. Call your care team.' });
  if (s.breathless) w.push({ id: 'breathless', level: 'call_now', source: S.triage, title: 'Breathlessness or chest pain', detail: 'Call your care team now. If it is severe, go to the nearest emergency department.' });
  if (s.confused) w.push({ id: 'confused', level: 'call_now', source: S.triage, title: 'New confusion', detail: 'New confusion or unusual drowsiness needs checking now. Call your care team.' });
  if (s.jaundice || s.darkUrine || s.rightRibPain) w.push({ id: 'liver_symptoms', level: 'today', source: S.triage, related: ['bili_total', 'alt'],
    title: 'Possible liver warning signs', detail: 'Yellow eyes or skin, dark urine or pain under the right ribs can mean the liver is under strain. Contact your care team today and ask whether you need a liver test (LFT).' });
  if (s.lessUrine || s.swelling) w.push({ id: 'kidney_symptoms', level: 'today', source: S.triage, related: ['creat'],
    title: 'Possible kidney warning signs', detail: 'Passing much less urine or new swelling can mean the kidneys need checking. Contact your care team today and ask whether you need a kidney test (KFT).' });
  if (s.vomitingNoFluids) w.push({ id: 'vomiting', level: 'today', source: S.triage, title: 'Can\'t keep fluids down', detail: 'Contact your care team today. Dehydration can build up quickly during chemo.' });
  if (s.diarrhoea4plus) w.push({ id: 'diarrhoea', level: 'today', source: S.triage, title: 'Diarrhoea 4 or more times above usual', detail: 'Contact your care team today and keep drinking fluids.' });
  if (s.mouthSoresCantEat) w.push({ id: 'mouth', level: 'today', source: S.triage, title: 'Mouth sores stopping you eating', detail: 'Contact your care team today; they can help with pain and nutrition.' });
  // Everyday questions (spec v1.2). The UKONS "two moderate problems make red" rule is not used: it has no public source we can cite.
  w.push(...ratingWarnings(s, drugs));
  if (ci?.inNadir && !w.some(x => x.id === 'fever')) {
    w.push({ id: 'nadir_window', level: 'info', source: S.fever, title: `Day ${ci.day}: low-immunity window`,
      detail: 'Blood counts are usually lowest around now. Check your temperature twice a day and wash hands often.' });
  }
  return w;
}

const get = (rows: LabRow[], id: string) => rows.find(r => r.analyteId === id && r.issues.length === 0 && r.canonical !== null);
const xULN = (r: LabRow) => (r.refHigh ? r.canonical! / r.refHigh : null);

export function labWarnings(rows: LabRow[], opts: { recentFever: boolean; ci: CycleInfo | null }): Warning[] {
  const w: Warning[] = [];
  const anc = get(rows, 'anc');
  if (anc) {
    const v = anc.canonical!;
    if (v < C.ancSevere) {
      // Without a fever, a very low count is expected around the low point of a cycle and the team already has the
      // result. Patient advice (Macmillan, Cancer Research UK) is to watch for signs of infection and call straight away
      // if they appear, so the card says exactly what to watch for. With a fever it is an emergency.
      w.push(opts.recentFever
        ? { id: 'anc_severe', level: 'call_now', source: S.ctcae, related: ['anc'], title: 'Neutrophils very low',
            detail: 'Very low neutrophils together with a fever is an emergency. Call your care team now.' }
        : { id: 'anc_severe', level: 'watch', source: `${S.ctcae}; Macmillan and Cancer Research UK patient advice`, related: ['anc'],
            title: 'Neutrophils very low: watch for infection',
            detail: 'Your protection against infection is very low for the next few days. Check your temperature twice a day, wash your hands often, and avoid crowds and anyone who is unwell.',
            watchFor: ['A temperature of 37.5 °C or above, or below 36 °C', 'Shivering, chills, or suddenly feeling unwell', 'A sore throat, cough, or burning when passing urine'] });
    } else if (v < C.ancLow) {
      w.push({ id: 'anc_low', level: 'next_visit', source: S.ctcae, related: ['anc'],
        title: 'Neutrophils low', detail: 'Your infection protection is lower than usual. Check your temperature twice a day and avoid crowds and people who are unwell. Call if you get a fever.' });
    }
  }
  const plt = get(rows, 'plt');
  if (plt) {
    if (plt.canonical! < C.pltVeryLow) w.push({ id: 'plt_vlow', level: 'today', source: S.ctcae, related: ['plt'], title: 'Platelets very low', detail: 'You may bruise or bleed easily. Contact your care team today, and call now if you notice bleeding.' });
    else if (plt.canonical! < C.pltLow) w.push({ id: 'plt_low', level: 'next_visit', source: S.ctcae, related: ['plt'], title: 'Platelets low', detail: 'Take care to avoid cuts and injuries. Tell your care team if you notice unusual bruising or bleeding.' });
  }
  const hb = get(rows, 'hb');
  if (hb) {
    if (hb.canonical! < C.hbVeryLow) w.push({ id: 'hb_vlow', level: 'today', source: S.ctcae, related: ['hb'], title: 'Haemoglobin very low', detail: 'This can cause tiredness, dizziness or breathlessness. Contact your care team today.' });
    else if (hb.canonical! < C.hbLow) w.push({ id: 'hb_low', level: 'next_visit', source: S.ctcae, related: ['hb'], title: 'Haemoglobin low', detail: 'You may feel more tired than usual. Mention it at your next visit, sooner if you feel breathless or dizzy.' });
  }
  const bili = get(rows, 'bili_total');
  if (bili && xULN(bili)) {
    const x = xULN(bili)!;
    if (x > C.biliTodayXULN) w.push({ id: 'bili_high', level: 'today', source: S.ctcae, related: ['bili_total'], title: 'Bilirubin high', detail: 'Your liver may be under strain. Contact your care team today, as some chemo doses depend on this.' });
    else if (x > C.biliWatchXULN) w.push({ id: 'bili_raised', level: 'next_visit', source: S.ctcae, related: ['bili_total'], title: 'Bilirubin raised', detail: 'Mention this to your care team before your next chemo.' });
  }
  for (const id of ['alt', 'ast'] as const) {
    const r = get(rows, id);
    if (r && xULN(r)) {
      const x = xULN(r)!;
      if (x > C.transTodayXULN) w.push({ id: `${id}_high`, level: 'today', source: S.ctcae, related: [id], title: `${BY_ID[id].name} high`, detail: 'This liver enzyme is well above normal. Contact your care team today.' });
      else if (x > C.transWatchXULN) w.push({ id: `${id}_raised`, level: 'next_visit', source: S.ctcae, related: [id], title: `${BY_ID[id].name} raised`, detail: 'Mention this to your care team before your next chemo.' });
    }
  }
  const cr = get(rows, 'creat');
  if (cr && xULN(cr)) {
    const x = xULN(cr)!;
    if (x > C.creatTodayXULN) w.push({ id: 'creat_high', level: 'today', source: S.ctcae, related: ['creat'], title: 'Creatinine high', detail: 'Your kidneys may need checking. Contact your care team today and keep drinking fluids unless told otherwise.' });
    else if (x > 1) w.push({ id: 'creat_raised', level: 'next_visit', source: S.ctcae, related: ['creat'], title: 'Creatinine slightly raised', detail: 'Mention this to your care team; some chemo doses depend on kidney function.' });
  }
  const k = get(rows, 'k');
  if (k && (k.canonical! < C.kLow || k.canonical! > C.kHigh)) w.push({ id: 'k', level: 'today', source: S.ctcae, related: ['k'], title: `Potassium ${k.canonical! < C.kLow ? 'low' : 'high'}`, detail: 'Potassium affects heart rhythm. Contact your care team today.' });
  const na = get(rows, 'na');
  if (na && (na.canonical! < C.naLow || na.canonical! > C.naHigh)) w.push({ id: 'na', level: 'today', source: S.ctcae, related: ['na'], title: `Sodium ${na.canonical! < C.naLow ? 'low' : 'high'}`, detail: 'Contact your care team today.' });
  const mg = get(rows, 'mg');
  if (mg && mg.canonical! < C.mgLow) w.push({ id: 'mg', level: 'today', source: S.ctcae, related: ['mg'], title: 'Magnesium low', detail: 'Some chemo medicines lower magnesium. Contact your care team today.' });
  const glu = get(rows, 'glucose');
  if (glu && glu.canonical! > C.glucoseHigh) w.push({ id: 'glucose', level: 'today', source: S.ctcae, related: ['glucose'], title: 'Blood sugar high', detail: 'Steroids given with chemo can raise blood sugar. Contact your care team today.' });

  // Tumour markers: never alarm
  for (const r of rows.filter(r => r.analyteId && BY_ID[r.analyteId].tier === 3)) {
    w.push({ id: `tm_${r.analyteId}`, level: 'info', source: 'Tumour marker guidance', related: [r.analyteId!], title: `${r.label} recorded`, detail: 'Tumour markers are best read as a trend over time with your oncologist. A single number on its own says little.' });
  }
  // Other out-of-range values the lab flagged (tier 1)
  for (const r of rows.filter(r => r.flag && (r.source === 'generic' || (r.analyteId && !w.some(x => x.related?.includes(r.analyteId!)) && BY_ID[r.analyteId].tier === 2)))) {
    w.push({ id: `flag_${r.analyteId ?? r.label}`, level: 'next_visit', source: 'Lab\'s own reference range', related: r.analyteId ? [r.analyteId] : [],
      title: `${r.label} ${r.flag === 'H' ? 'above' : 'below'} the lab's normal range`, detail: 'Slightly out-of-range values are common during treatment. Mention it at your next visit.' });
  }
  // Check before you travel
  if (opts.ci && opts.ci.daysToNextChemo !== null && opts.ci.daysToNextChemo <= 3) {
    const reasons: string[] = [];
    if (anc && anc.canonical! < C.preChemoAnc) reasons.push('neutrophils');
    if (plt && plt.canonical! < C.preChemoPlt) reasons.push('platelets');
    if (bili && xULN(bili)! > 1) reasons.push('bilirubin');
    if (cr && xULN(cr)! > 1) reasons.push('creatinine');
    if (reasons.length) w.push({ id: 'pre_chemo', level: 'today', source: S.preChemo, related: [],
      title: 'Call before you travel for chemo',
      detail: `Your ${reasons.join(', ')} ${reasons.length > 1 ? 'are' : 'is'} below the level many teams need to give chemo. Call your oncology team before you travel, as your cycle may be moved or the dose changed.` });
  }
  return w;
}

export interface TestGap { panel: Panel; drugs: string[]; detail: string }

/** Tests the patient's own medicines recommend that are not on record recently. Informational, never red. */
export function testGaps(drugNames: string[], recentPanels: Set<Panel>): TestGap[] {
  const need = new Map<Panel, string[]>();
  for (const n of drugNames) {
    const d = findDrug(n);
    if (!d) continue;
    for (const p of d.monitor) if (p !== 'CBC' || !recentPanels.has('CBC')) need.set(p, [...(need.get(p) ?? []), d.names[0]]);
  }
  return [...need.entries()].filter(([p]) => !recentPanels.has(p)).map(([panel, drugs]) => ({
    panel, drugs,
    detail: `Your treatment includes ${drugs.join(' and ')}. Its prescribing information recommends ${PANEL_LABEL[panel]} during treatment, and none is on record for this cycle. We recommend getting one before your next cycle. Most labs do it as a walk-in test; upload the report here and we'll check it.`,
  }));
}

export const LEVEL_ORDER: Level[] = ['call_now', 'today', 'watch', 'next_visit', 'info'];
export const sortWarnings = (w: Warning[]) => [...w].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
