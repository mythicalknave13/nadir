// Free-text symptom check-in. The AI (or, without it, fixed word matching) only turns symptom chips ON
// for the person to confirm. What to do next is always decided by the fixed rules in rules.ts.
import type { SymptomEntry } from './rules';
import { SYMPTOMS } from './symptoms';

export type SymptomKey = Exclude<keyof SymptomEntry, 'tempC' | 'ratings' | 'extras' | 'weightKg'>;
export const DESCRIBABLE: SymptomKey[] = SYMPTOMS.map(s => s.key as SymptomKey);

/** Fixed word lists, run on every description so a clear word like "shivering" is never missed even if the AI misses it. */
const WORDS: [SymptomKey, RegExp][] = [
  ['chills', /\b(shiver\w*|chill\w*|rigou?rs?|shak(e|es|ing|y)|teeth chattering|cold sweats?)\b/],
  ['bleeding', /\b(bleed\w*|blood (in|from)|black (stools?|poo|motion)|tarry)\b/],
  ['breathless', /\b(breathless\w*|short of breath|can'?t breathe|hard to breathe|chest pain)\b/],
  ['confused', /\b(confus\w*|very drowsy|not making sense|hard to wake)\b/],
  ['vomitingNoFluids', /\b(can'?t keep (anything|fluids?|water|food) down|vomit(ing|ed)? (everything|all day))\b/],
  ['jaundice', /\b(yellow (eyes|skin)|jaundice)\b/],
  ['darkUrine', /\bdark (urine|pee)\b/],
  ['rightRibPain', /\bpain (under|below|on) (the |my |her |his )?right (ribs?|side)\b/],
  ['lessUrine', /\b(less|very little|hardly any) (urine|pee|peeing)\b/],
  ['noUrineDay', /\bno (urine|pee)\b/],
  ['swelling', /\b(swell\w*|swollen)\b/],
  ['unwell', /\b(unwell|flu-?like|feel\w* (awful|terrible|ill|very weak))\b/],
  ['feverMedsTaken', /\b(paracetamol|dolo|crocin|calpol|ibuprofen|steroids?|dexa\w*)\b/],
];

export function matchWords(text: string): SymptomKey[] {
  const t = text.toLowerCase();
  return WORDS.filter(([, re]) => re.test(t)).map(([k]) => k);
}

/** A temperature written in the text, in °C. Only plausible body temperatures; °F is converted. */
export function findTemperature(text: string): number | undefined {
  for (const m of text.matchAll(/(\d{2,3}(?:[.,]\d)?)\s*(°\s*[cf]?|deg\w*\s*[cf]?|[cf]\b)?/gi)) {
    const v = Number(m[1].replace(',', '.'));
    const unit = (m[2] ?? '').toLowerCase();
    const hasDecimal = /[.,]/.test(m[1]);
    if (!unit && !hasDecimal) continue; // a bare "38" could be anything
    if (v >= 34 && v <= 43) return v;
    if (v >= 93 && v <= 110) return Math.round(((v - 32) * 5) / 9 * 10) / 10;
  }
  return undefined;
}

export const SYMPTOM_SCHEMA = {
  type: 'object',
  properties: {
    symptoms: { type: 'array', items: { type: 'string', enum: DESCRIBABLE } },
    question: { type: 'string' },
  },
  required: ['symptoms'],
};

export const SYMPTOM_SYSTEM = `You turn a chemotherapy patient's or carer's own words into a checklist. Return JSON only.
"symptoms": the keys from this list that the text clearly describes: ${SYMPTOMS.map(s => `${s.key} (${s.label})`).join('; ')}.
Use only those keys. If unsure about one, leave it out. "question": optionally one short question that would make an unclear description clearer, for example whether shaking is shivering with feeling cold. Never give advice, never say what to do, never diagnose.`;

/** Parses the model's JSON and keeps only known keys and a short, plain question. */
// Facts (not symptoms) are only ticked when the person actually wrote them: the model may never
// guess that someone took paracetamol or steroids, because that changes how a fever is read.
export const STATED_ONLY: SymptomKey[] = ['feverMedsTaken'];
export function mergeFound(ai: SymptomKey[], words: SymptomKey[]): SymptomKey[] {
  return [...new Set([...ai.filter(k => !STATED_ONLY.includes(k) || words.includes(k)), ...words])];
}

export function parseModel(text: string): { symptoms: SymptomKey[]; question?: string } {
  try {
    const j = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()) as { symptoms?: unknown; question?: unknown };
    const symptoms = Array.isArray(j.symptoms) ? j.symptoms.filter((k): k is SymptomKey => DESCRIBABLE.includes(k as SymptomKey)) : [];
    const q = typeof j.question === 'string' ? j.question.trim() : '';
    const question = q && q.length <= 140 && q.endsWith('?') && !/\b(call|go to|take|should|hospital|emergency)\b/i.test(q) ? q : undefined;
    return { symptoms, question };
  } catch { return { symptoms: [] }; }
}
