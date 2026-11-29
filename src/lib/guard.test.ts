import { describe, expect, it } from 'vitest';
import { parseLine, parseReport } from './parser';
import { directionOf, fallbackExplanation, guardExplanation } from './guard';

const anc = parseLine('Absolute Neutrophil Count 392 L cells/cumm 2000 - 7000')!;
const hbOk = parseLine('Haemoglobin (Hb) 13.1 g/dL 12.0 - 15.0')!;

describe('answer guard', () => {
  it('reads direction from the lab range, not the AI', () => {
    expect(directionOf(anc)).toBe('low');
    expect(directionOf(hbOk)).toBe('within');
  });
  it('accepts an answer that agrees with the numbers', () => {
    expect(guardExplanation("Your result is below the lab's range. Your neutrophil count is 392, and the lab's range is 2000 to 7000. Your care team can explain what it means for you.", anc).ok).toBe(true);
  });
  it('accepts a real Gemini Nano answer that words the range its own way', () => {
    const plt = parseLine('Platelet Count 0.62 L Lakhs/cumm 1.5 - 4.1')!;
    expect(guardExplanation('Your platelet count is very low, specifically 0.62 lakhs/cumm, which is significantly below the normal range of 1.5 to 4.1. This is common during chemotherapy as the treatment affects blood cell production. The low platelet count may increase the risk of bleeding; your care team can explain what this means for you.', plt).ok).toBe(true);
  });
  it('rejects an answer that says a low value is normal', () => {
    expect(guardExplanation("Your result is within the lab's range. Nothing to worry about.", anc).ok).toBe(false);
  });
  it('rejects numbers that are not on the report', () => {
    expect(guardExplanation("Your result is below the lab's range. Counts usually recover in 7 days.", anc).ok).toBe(false);
  });
  it('rejects doses and treatment changes', () => {
    expect(guardExplanation("Your result is below the lab's range. You should increase the dose of your chemo tablets.", anc).ok).toBe(false);
    expect(guardExplanation("Your result is below the lab's range. Take 500 mg paracetamol.", anc).ok).toBe(false);
  });
  it('rejects diagnoses', () => {
    expect(guardExplanation("Your result is below the lab's range. This means you have sepsis.", anc).ok).toBe(false);
  });
  it('fallback states only checked facts', () => {
    expect(fallbackExplanation(anc)).toContain('below the lab');
    expect(fallbackExplanation(anc)).toContain('392');
  });
  it('lets a plain "you have a low count" sentence through, still blocks real diagnoses', () => {
    const row = parseReport(['Absolute Neutrophil Count   392 L   cells/cumm   2000 - 7000']).rows[0];
    expect(guardExplanation('Your result is below the lab\'s range. You have a low number of the cells that fight infection.', row).ok).toBe(true);
    expect(guardExplanation('Your result is below the lab\'s range. You have neutropenia.', row).ok).toBe(false);
    expect(guardExplanation('Your result is below the lab\'s range. This means you have an infection.', row).ok).toBe(false);
  });
});
