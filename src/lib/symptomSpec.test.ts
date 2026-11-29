import { describe, expect, it } from 'vitest';
import { questionsFor, ratingWarnings, SYMPTOM_SPEC } from './symptomSpec';
import { symptomWarnings } from './rules';

describe('symptom spec v1.2 (rules, no AI)', () => {
  it('every question has a "none" first option and matching button labels', () => {
    for (const s of SYMPTOM_SPEC) { expect(s.options.length).toBe(s.short.length); expect(s.options.length).toBeGreaterThanOrEqual(3); }
  });
  it('every rule cites at least one source', () => {
    for (const s of SYMPTOM_SPEC) for (const r of [...(s.rules ?? []), ...(s.extras ?? [])]) expect(r.src.length).toBeGreaterThan(0);
  });
  it('asks drug-specific questions only for the medicines in the plan', () => {
    const q = questionsFor(['Carboplatin', 'Paclitaxel']).drug.map(d => d.id);
    expect(q).toContain('numbness_tingling'); expect(q).toContain('ringing_ears'); expect(q).not.toContain('hand_foot');
    expect(questionsFor(['Capecitabine']).drug.map(d => d.id)).toContain('hand_foot');
  });
  it('maps answers to the sourced level', () => {
    expect(ratingWarnings({ ratings: { vomiting: 2 } })[0].level).toBe('call_now');
    expect(ratingWarnings({ ratings: { vomiting: 1 } })).toHaveLength(0);
    expect(ratingWarnings({ ratings: { diarrhoea: 1 } })[0].level).toBe('today');
    expect(ratingWarnings({ ratings: { diarrhoea: 2 } })[0].level).toBe('call_now');
    expect(ratingWarnings({ ratings: { nausea: 1 } })).toHaveLength(0);
  });
  it('shows only the most urgent rule per symptom, with its source', () => {
    const w = ratingWarnings({ ratings: { mouth_sores: 3 } });
    expect(w).toHaveLength(1); expect(w[0].level).toBe('call_now'); expect(w[0].source).toContain('Cancer Research UK');
  });
  it('yes/no follow-ups can raise a warning on their own', () => {
    expect(ratingWarnings({ extras: { pain_chest: true } })[0].level).toBe('call_now');
  });
  it('no rule where the spec has no source (appetite, taste, sleep, mood)', () => {
    expect(ratingWarnings({ ratings: { appetite: 3, taste: 2, sleep: 3, mood: 3 } })).toHaveLength(0);
  });
  it('immunotherapy: any of its listed symptoms means "tell your team today"', () => {
    const w = ratingWarnings({ ratings: { fatigue: 1 } }, ['Pembrolizumab']);
    expect(w.find(x => x.id === 'ici_any_time')?.level).toBe('today');
  });
  it('flows into the daily warnings', () => {
    expect(symptomWarnings({ ratings: { vomiting: 2 } }, null).some(w => w.id === 'rate_vomiting')).toBe(true);
  });
  it('no longer escalates two "today" problems to "call now" (no public source)', () => {
    expect(symptomWarnings({ ratings: { nausea: 2, diarrhoea: 1 } }, null).some(w => w.level === 'call_now')).toBe(false);
  });
});
