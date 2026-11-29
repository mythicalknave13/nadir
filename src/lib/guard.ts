// Answer guard: an AI explanation is shown only if it agrees with the numbers.
// The direction (low / high / within range) comes from the lab's printed range, never from the AI.
import type { LabRow } from './parser';

export type Direction = 'low' | 'high' | 'within' | 'unknown';

export function directionOf(row: LabRow): Direction {
  if (row.flag === 'L') return 'low';
  if (row.flag === 'H') return 'high';
  if (row.refLow != null && row.value < row.refLow) return 'low';
  if (row.refHigh != null && row.value > row.refHigh) return 'high';
  if (row.refLow != null || row.refHigh != null) return 'within';
  return 'unknown';
}

export const OPENING: Record<Direction, string> = {
  low: 'Your result is below the lab\'s range.',
  high: 'Your result is above the lab\'s range.',
  within: 'Your result is within the lab\'s range.',
  unknown: 'The lab did not print a range for this test.',
};

const NUM = /\d+(?:[.,]\d+)?/g;
const DOSE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|g|ml|iu|units?|tablets?|tabs?|capsules?)\b/i;
const TREATMENT = /\b(?:take|stop taking|start taking|increase|decrease|skip|double)\b[^.]{0,30}\b(?:dose|medicine|medication|tablet|chemo|pill)s?\b/i;
// "You have a low neutrophil count" is a fair description; "you have an infection" or "neutropenia" is a diagnosis.
const DIAGNOSIS = /\b(?:(?:you have|you've got|this means you have|you are suffering from)\s+(?:an?\s+)?(?:infection|neutropenia|neutropenic|an[a]?emia|leuka?emia|sepsis|cancer|disease|liver (?:damage|disease|failure)|kidney (?:damage|disease|failure)|condition|syndrome)|diagnos\w*|neutropenia|neutropenic sepsis|leuka?emia|sepsis|cancer (?:has|is) (?:spread|back|worse))\b/i;
const WRONG: Record<Exclude<Direction, 'unknown'>, RegExp> = {
  // "below the normal range" is a correct statement, so "normal range" alone is not a contradiction
  low: /\b(?:above|higher than|within|inside|is in range|in the normal range)\b/i,
  high: /\b(?:below|lower than|within|inside|is in range|in the normal range)\b/i,
  within: /\b(?:below|above|lower than|higher than|outside)\b/i,
};

const SAYS: Record<Exclude<Direction, 'unknown'>, RegExp> = {
  low: /\b(?:below|lower than|low)\b/, high: /\b(?:above|higher than|high)\b/, within: /\b(?:within|inside|in range|normal range)\b/,
};
const WORD = { low: 'below', high: 'above', within: 'within' } as const;

export interface GuardResult { ok: boolean; reason?: string }

/** English answers are fully checked. Malayalam/Hindi answers get the number, dose and diagnosis checks only. */
export function guardExplanation(text: string, row: LabRow, lang: 'en' | 'ml' | 'hi' = 'en'): GuardResult {
  const dir = directionOf(row);
  if (lang === 'en' && dir !== 'unknown') {
    const first = (text.trim().split(/(?<=[.!?])\s+/)[0] ?? '').toLowerCase();
    if (!SAYS[dir].test(first)) return { ok: false, reason: `the AI's first sentence did not say the result is ${WORD[dir]} the lab's range` };
    if (WRONG[dir].test(first)) return { ok: false, reason: 'the AI contradicted the lab range' };
  }
  const allowed = new Set([...`${row.valueText} ${row.refText} ${row.unitText}`.matchAll(NUM)].map(m => norm(m[0])));
  [row.value, row.refLow, row.refHigh].forEach(v => v != null && allowed.add(norm(String(v))));
  for (const m of text.matchAll(NUM)) {
    if (!allowed.has(norm(m[0]))) return { ok: false, reason: `the AI mentioned a number (${m[0]}) that is not on your report` };
  }
  if (DOSE.test(text) || TREATMENT.test(text)) return { ok: false, reason: 'the AI mentioned medicine doses or treatment changes' };
  if (DIAGNOSIS.test(text)) return { ok: false, reason: 'the AI sounded like a diagnosis' };
  return { ok: true };
}

const norm = (s: string) => String(Number(s.replace(/,/g, '')));

/** Safe text shown when the AI answer is withheld or unavailable. */
export function fallbackExplanation(row: LabRow): string {
  const dir = directionOf(row);
  const range = row.refText ? ` The lab's range is ${row.refText}.` : '';
  return `${OPENING[dir]} Your value is ${row.valueText} ${row.unitText}.${range} Your care team can explain what it means for you.`.replace(/\s+/g, ' ');
}
