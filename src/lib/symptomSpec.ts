// Everyday side-effect questions for the daily check-in, built from the Nadir symptom spec v1.2.
// Wording is our own plain English (not PRO-CTCAE or UKONS text). Every warning rule cites the public
// source it comes from. Where the spec says NO SOURCE there is no rule: the answer is only tracked for patterns.
// FIXED RULES, NOT AI. These need clinical sign-off before real-world use.

import type { Level, Warning } from './rules';

export const SRC = {
  macmillan: { label: 'Macmillan Cancer Support: side effects of chemotherapy', url: 'https://www.macmillan.org.uk/cancer-information-and-support/treatment/types-of-treatment/chemotherapy/side-effects-of-chemotherapy' },
  macmillanInfection: { label: 'Macmillan Cancer Support: infection', url: 'https://www.macmillan.org.uk/cancer-information-and-support/impacts-of-cancer/infection' },
  cruk: { label: 'Cancer Research UK: chemotherapy side effects', url: 'https://www.cancerresearchuk.org/about-cancer/treatment/chemotherapy/side-effects' },
  ctcae: { label: 'NCI CTCAE v6.0', url: 'https://dctd.cancer.gov/research/ctep-trials/for-sites/adverse-events/ctcae-v6.pdf' },
  esmoDiarrhoea: { label: 'ESMO guideline on diarrhoea in cancer patients (2018)', url: 'https://pubmed.ncbi.nlm.nih.gov/29931177/' },
  ici: { label: 'Pembrolizumab and nivolumab prescribing information (DailyMed)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287' },
} as const;
type SrcKey = keyof typeof SRC;

export interface Rule { min: number; level: Level; detail: string; src: SrcKey[] }
export interface Extra { id: string; label: string; level: Level; detail: string; src: SrcKey[]; showFrom?: number }
export interface SymptomDef {
  id: string;
  name: string;              // short name used in patterns ("Nausea")
  question: string;
  options: string[];         // index = level; 0 is always "none"
  short: string[];           // button labels, same length as options
  group: 'core' | 'drug' | 'more';
  drugs?: string[];          // lower-case drug names that make this question appear (group 'drug')
  cumulative?: boolean;      // a source says it can build up across cycles
  rules?: Rule[];
  extras?: Extra[];
}

const ADL = 'making everyday tasks harder';
const SELF = 'stopping me looking after myself';

export const SYMPTOM_SPEC: SymptomDef[] = [
  // ---- asked every day ----
  { id: 'fatigue', name: 'Tiredness', group: 'core', cumulative: true, question: 'How tired have you felt?',
    options: ['Not tired', 'Tired, but rest helps', `Tired even after rest, ${ADL}`, 'Tired even after rest, I need help looking after myself'],
    short: ['No', 'Rest helps', 'Hard to do things', 'Need help'],
    rules: [{ min: 3, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK lists feeling unwell and unable to get out of bed as a sign of infection during chemo. Call your 24-hour advice line now.' }] },
  { id: 'nausea', name: 'Nausea', group: 'core', question: 'Have you felt sick (queasy)?',
    options: ['No', "A little, but I'm eating as usual", "I'm eating or drinking less than usual", 'I can hardly eat or drink anything'],
    short: ['No', 'A little', 'Eating less', 'Hardly eating'],
    rules: [{ min: 2, level: 'today', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital as soon as possible if you keep feeling sick. Anti-sickness medicine can often be changed.' }] },
  { id: 'vomiting', name: 'Vomiting', group: 'core', question: 'Have you been sick (vomited) in the last 24 hours?',
    options: ['No', 'Once', '2 or more times'], short: ['No', 'Once', '2 or more'],
    rules: [{ min: 2, level: 'call_now', src: ['macmillan', 'cruk'], detail: 'Macmillan advises contacting the hospital if you are sick more than once in 24 hours. Call your 24-hour advice line now.' }] },
  { id: 'mouth_sores', name: 'Mouth or throat soreness', group: 'core', question: 'Is your mouth or throat sore, or do you have mouth ulcers?',
    options: ['No', 'A little sore', 'Sore or ulcers, but I can still eat and drink', 'So sore it is hard to eat or drink'],
    short: ['No', 'A little', 'Sore, can eat', 'Hard to eat'],
    // Macmillan: always tell the team; CRUK: a sore mouth or throat is an infection sign. The split by level is app-defined.
    rules: [
      { min: 1, level: 'today', src: ['macmillan'], detail: 'Macmillan advises always telling your chemotherapy nurse or doctor about a sore mouth or ulcers.' },
      { min: 3, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK lists a sore mouth or throat as a possible sign of infection during chemo. Call your 24-hour advice line now.' },
    ] },
  { id: 'diarrhoea', name: 'Diarrhoea', group: 'core', question: 'Have you had loose or watery poo, more than is normal for you?',
    options: ['No change', 'A little looser or more often', `4 to 6 more times a day than normal, or ${ADL}`, "7 or more extra times a day, or I can't look after myself"],
    short: ['No', 'A little', '4 to 6 extra', '7 or more'],
    rules: [
      { min: 1, level: 'today', src: ['cruk'], detail: 'Cancer Research UK advises contacting your advice line about any change in your bowel habit during chemo.' },
      { min: 2, level: 'call_now', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital straight away for diarrhoea more than 4 times in a day. Keep drinking fluids.' },
    ],
    extras: [
      { id: 'diarrhoea_night', label: 'Diarrhoea at night', level: 'call_now', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital straight away for diarrhoea at night.' },
      { id: 'diarrhoea_blood', label: 'Blood in it', level: 'call_now', src: ['esmoDiarrhoea'], detail: 'Blood loss with diarrhoea is a warning sign in ESMO guidance. Call your 24-hour advice line now.' },
      { id: 'diarrhoea_stoma', label: 'Stoma bag filling more than usual', level: 'call_now', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital straight away for a moderate or severe increase in stoma output.' },
      { id: 'diarrhoea_meds', label: 'Anti-diarrhoea tablets not working after 24 hours', level: 'call_now', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital straight away if anti-diarrhoea medicine has not worked within 24 hours.' },
    ] },
  { id: 'pain_general', name: 'Pain', group: 'core', question: 'Have you had pain?',
    options: ['No pain', 'Mild pain', `Moderate pain, ${ADL}`, `Severe pain, ${SELF}`], short: ['No', 'Mild', 'Moderate', 'Severe'],
    extras: [
      { id: 'pain_new', label: 'New pain, not there before treatment', level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK lists new pain anywhere in the body as a possible sign of infection during chemo. Call your 24-hour advice line now.' },
      { id: 'pain_chest', label: 'Chest pain', level: 'call_now', src: ['macmillan'], detail: 'Macmillan advises contacting the hospital straight away for chest pain, especially if it is worse when you breathe in. If it is severe, call an ambulance.' },
    ] },

  // ---- shown when the plan includes a medicine linked to it ----
  { id: 'numbness_tingling', name: 'Numbness or tingling', group: 'drug', cumulative: true,
    drugs: ['oxaliplatin', 'paclitaxel', 'docetaxel', 'cisplatin', 'carboplatin', 'pembrolizumab', 'nivolumab'],
    question: 'Numbness, tingling or pins and needles in your hands or feet?',
    options: ['No', 'Mild', 'It makes everyday tasks harder (buttons, writing, walking)', `It is ${SELF}`], short: ['No', 'Mild', 'Hard to do things', 'Need help'],
    rules: [{ min: 1, level: 'next_visit', src: ['macmillan', 'cruk'], detail: 'Macmillan and Cancer Research UK advise telling your team about numbness or tingling. It can build up over cycles.' }],
    extras: [{ id: 'tingling_cold', label: 'Cold makes it worse', level: 'next_visit', showFrom: 1, src: ['macmillan'], detail: 'Mention that cold makes it worse. Your team may suggest avoiding cold drinks and cold air for a few days after treatment.' }] },
  { id: 'hand_foot', name: 'Sore hands or feet', group: 'drug', drugs: ['capecitabine', 'fluorouracil'],
    question: 'Are your palms or soles red, sore, peeling or blistered?',
    options: ['No', 'Red or swollen but not painful', `Peeling, blisters or cracks with pain, ${ADL}`, `Severe and painful, ${SELF}`], short: ['No', 'Red', 'Painful', 'Severe'],
    rules: [{ min: 1, level: 'next_visit', src: ['macmillan'], detail: 'Macmillan advises telling your cancer doctor or nurse about any skin changes.' }] },
  { id: 'ringing_ears', name: 'Ringing in the ears', group: 'drug', cumulative: true, drugs: ['cisplatin', 'carboplatin', 'docetaxel'],
    question: 'Ringing or buzzing in your ears, or any change in hearing?',
    options: ['No', 'Mild', `Moderate, ${ADL}`, 'Severe'], short: ['No', 'Mild', 'Moderate', 'Severe'],
    rules: [{ min: 1, level: 'next_visit', src: ['macmillan', 'cruk'], detail: 'Macmillan and Cancer Research UK advise telling your team about any change in hearing or ringing in the ears.' }] },
  { id: 'rash', name: 'Rash', group: 'drug', drugs: ['pembrolizumab', 'nivolumab', 'gemcitabine', 'docetaxel'], question: 'Do you have a new rash?',
    options: ["No", "Yes, it doesn't bother me", 'Yes, it is itchy or sore', 'Yes, it covers a large area or is very uncomfortable'], short: ['No', 'Mild', 'Itchy or sore', 'Large area'],
    rules: [{ min: 1, level: 'next_visit', src: ['macmillan'], detail: 'Macmillan advises telling your cancer doctor or nurse about any skin changes or rashes.' }],
    extras: [{ id: 'petechiae', label: "Tiny red or purple spots that don't fade", level: 'call_now', showFrom: 0, src: ['cruk'], detail: 'Cancer Research UK advises contacting your advice line straight away for tiny red or purple spots on the skin.' }] },
  { id: 'itching', name: 'Itching', group: 'drug', drugs: ['pembrolizumab', 'nivolumab'], question: 'Has your skin been itchy?',
    options: ['No', 'In one small area', 'Widespread, comes and goes', 'Widespread and constant, or stopping me sleeping'], short: ['No', 'Small area', 'Widespread', 'Constant'],
    rules: [{ min: 1, level: 'next_visit', src: ['macmillan'], detail: 'Macmillan advises telling your cancer doctor or nurse about skin changes.' }] },
  { id: 'limb_swelling', name: 'Arm or leg swelling', group: 'drug', cumulative: true, drugs: ['docetaxel', 'gemcitabine', 'capecitabine'],
    question: 'Any swelling in an arm or leg?',
    options: ['No', 'Slight', `Clearly swollen, ${ADL}`, `Very swollen, ${SELF}`], short: ['No', 'Slight', 'Swollen', 'Very swollen'],
    rules: [{ min: 1, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK advises contacting your advice line immediately if you have swelling in your leg.' }],
    extras: [{ id: 'swelling_one_side', label: 'Only one side, or red, hot or throbbing', level: 'call_now', showFrom: 1, src: ['macmillan'], detail: 'Macmillan says throbbing pain, redness or swelling in one arm or leg can be a sign of a blood clot. Contact the hospital straight away.' }] },
  { id: 'breathless', name: 'Shortness of breath', group: 'drug', drugs: ['gemcitabine', 'docetaxel', 'pembrolizumab', 'nivolumab'],
    question: 'Have you felt short of breath?',
    options: ['No', 'Only when I do a lot (stairs)', 'When I do very little (dressing, walking across a room)', 'Even when resting'], short: ['No', 'On stairs', 'Doing little', 'At rest'],
    rules: [
      { min: 1, level: 'today', src: ['cruk'], detail: 'Cancer Research UK advises telling your doctor or nurse if you feel breathless.' },
      { min: 3, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK advises calling 999 or going to A&E for severe breathlessness.' },
    ],
    extras: [{ id: 'breath_sudden', label: 'It came on suddenly', level: 'call_now', showFrom: 1, src: ['macmillan'], detail: 'Macmillan says sudden breathlessness can be a sign of a blood clot. Contact the hospital straight away.' }] },
  { id: 'cough', name: 'Cough', group: 'drug', drugs: ['pembrolizumab', 'nivolumab'], question: 'Have you had a cough?',
    options: ['No', 'Mild', `Moderate, ${ADL}`, 'Severe'], short: ['No', 'Mild', 'Moderate', 'Severe'],
    extras: [
      { id: 'cough_green', label: 'Coughing up green phlegm', level: 'call_now', showFrom: 1, src: ['cruk'], detail: 'Cancer Research UK lists coughing up green phlegm as a sign of infection. Contact your advice line immediately.' },
      { id: 'cough_sudden', label: 'It came on suddenly', level: 'call_now', showFrom: 1, src: ['macmillan'], detail: 'Macmillan lists sudden coughing as a possible sign of a blood clot. Contact the hospital straight away.' },
    ] },
  { id: 'urination', name: 'Pain passing urine', group: 'drug', drugs: ['cyclophosphamide', 'gemcitabine'],
    question: 'Does it hurt or burn when you pass urine, or are you going more often?',
    options: ['No', 'Mild', `Moderate, ${ADL}`, 'Severe'], short: ['No', 'Mild', 'Moderate', 'Severe'],
    rules: [{ min: 1, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK lists pain when passing urine, or going more often, as a sign of infection. Contact your advice line immediately.' }],
    extras: [{ id: 'urine_blood', label: 'Blood in urine', level: 'call_now', showFrom: 0, src: ['cruk'], detail: 'Blood in your urine needs checking. Contact your advice line now.' }] },
  { id: 'muscle_pain', name: 'Muscle or joint aches', group: 'drug', drugs: ['paclitaxel', 'docetaxel', 'nivolumab'], question: 'Have your muscles or joints ached?',
    options: ['No', 'Mild aching', `Moderate, ${ADL}`, `Severe, ${SELF}`], short: ['No', 'Mild', 'Moderate', 'Severe'],
    rules: [{ min: 3, level: 'call_now', src: ['cruk'], detail: 'Cancer Research UK lists extreme muscle pain among signs that need urgent help. Call your 24-hour advice line now, or 999 if you feel very unwell.' }] },
  { id: 'hair_loss', name: 'Hair loss', group: 'drug', drugs: ['doxorubicin', 'paclitaxel', 'docetaxel', 'cyclophosphamide', 'irinotecan'], question: 'Have you noticed hair loss?',
    options: ['No', 'Some, only noticeable close up', 'A lot, noticeable to others'], short: ['No', 'Some', 'A lot'] },

  // ---- optional, under "More questions" ----
  { id: 'appetite', name: 'Appetite', group: 'more', question: 'How has your appetite been?',
    options: ['Normal', 'A bit less, but eating as usual', "I'm eating less than usual", "I'm hardly eating and losing weight"], short: ['Normal', 'A bit less', 'Eating less', 'Hardly eating'] },
  { id: 'constipation', name: 'Constipation', group: 'more', question: 'Trouble opening your bowels (constipation)?',
    options: ['No', 'Now and then', "Most days, and I'm using laxatives regularly", 'Very bad, nothing is working'], short: ['No', 'Now and then', 'Most days', 'Very bad'],
    rules: [
      { min: 1, level: 'next_visit', src: ['macmillan'], detail: 'Macmillan advises telling your nurse or doctor if you are constipated.' },
      { min: 2, level: 'today', src: ['cruk'], detail: 'Cancer Research UK advises contacting your advice line about any change in bowel habit.' },
    ] },
  { id: 'taste', name: 'Taste changes', group: 'more', question: 'Does food or drink taste different?',
    options: ['No', 'A little different, I eat as usual', "Different or unpleasant, and I've changed what I eat"], short: ['No', 'A little', 'Changed eating'] },
  { id: 'sleep', name: 'Sleep', group: 'more', question: 'Trouble sleeping (getting to sleep, staying asleep, waking early)?',
    options: ['No', 'A little', 'Moderate', 'Severe'], short: ['No', 'A little', 'Moderate', 'Severe'] },
  { id: 'anxiety', name: 'Worry', group: 'more', question: 'Have you felt worried, anxious or on edge?',
    options: ['No', 'A little', `Quite a lot, ${ADL}`, `Very much, ${SELF}`], short: ['No', 'A little', 'Quite a lot', 'Very much'],
    rules: [{ min: 2, level: 'next_visit', src: ['macmillan'], detail: 'Macmillan advises telling your cancer doctor or nurse if you feel anxious or restless. Support is available.' }] },
  { id: 'mood', name: 'Low mood', group: 'more', question: 'Have you felt low, sad or down?',
    options: ['No', 'A little', `Quite a lot, ${ADL}`, `Very much, ${SELF}`], short: ['No', 'A little', 'Quite a lot', 'Very much'] },
];

export const SPEC_BY_ID: Record<string, SymptomDef> = Object.fromEntries(SYMPTOM_SPEC.map(s => [s.id, s]));
const ICI = ['pembrolizumab', 'nivolumab'];
const ICI_SYMPTOMS = ['diarrhoea', 'fatigue', 'rash', 'cough', 'breathless'];

/** Questions to show for this plan: the core set, plus the ones linked to the patient's medicines. */
export function questionsFor(drugs: string[]): { core: SymptomDef[]; drug: SymptomDef[]; more: SymptomDef[] } {
  const d = drugs.map(x => x.toLowerCase());
  return {
    core: SYMPTOM_SPEC.filter(s => s.group === 'core'),
    drug: SYMPTOM_SPEC.filter(s => s.group === 'drug' && s.drugs!.some(x => d.includes(x))),
    more: SYMPTOM_SPEC.filter(s => s.group === 'more'),
  };
}

export const sourceText = (keys: readonly SrcKey[]) => keys.map(k => SRC[k].label).join('; ');

export interface Ratings { ratings?: Record<string, number>; extras?: Record<string, boolean> }

/** Warnings from the everyday questions. Only the most urgent rule per symptom is shown. */
export function ratingWarnings(c: Ratings, drugs: string[] = []): Warning[] {
  const w: Warning[] = [];
  const order: Level[] = ['call_now', 'today', 'watch', 'next_visit', 'info'];
  for (const [id, level] of Object.entries(c.ratings ?? {})) {
    const def = SPEC_BY_ID[id];
    if (!def || !level) continue;
    const hits = (def.rules ?? []).filter(r => level >= r.min).sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
    if (hits[0]) w.push({ id: `rate_${id}`, level: hits[0].level, title: `${def.name}: ${def.options[level].charAt(0).toLowerCase()}${def.options[level].slice(1)}`, detail: hits[0].detail, source: sourceText(hits[0].src), related: [id] });
  }
  for (const def of SYMPTOM_SPEC) for (const x of def.extras ?? []) {
    if (c.extras?.[x.id]) w.push({ id: `extra_${x.id}`, level: x.level, title: `${def.name}: ${x.label.charAt(0).toLowerCase()}${x.label.slice(1)}`, detail: x.detail, source: sourceText(x.src), related: [def.id] });
  }
  // Immunotherapy: side effects can start at any time, even after treatment ends (prescribing information).
  const onIci = drugs.some(d => ICI.includes(d.toLowerCase()));
  const iciHits = onIci ? ICI_SYMPTOMS.filter(id => (c.ratings?.[id] ?? 0) >= 1 && !w.some(x => x.related?.includes(id) && x.level === 'call_now')) : [];
  if (iciHits.length) w.push({ id: 'ici_any_time', level: 'today', source: SRC.ici.label, related: iciHits,
    title: `Immunotherapy: ${iciHits.map(id => SPEC_BY_ID[id].name.toLowerCase()).join(', ')}`,
    detail: 'The prescribing information says immune-related side effects can happen at any time, including after treatment ends. Tell your team today about what you logged.' });
  return w;
}
