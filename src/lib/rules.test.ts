import { describe, expect, it } from 'vitest';
import { parseReport } from './parser';
import { labWarnings, RULES_CONFIG, setTeamFever, symptomWarnings, testGaps } from './rules';
import { cycleInfo, upcomingLabs, type TreatmentPlan } from './calendar';

const plan: TreatmentPlan = {
  startDate: '2026-11-01', cycleLengthDays: 21, cycles: 6, nadirStartDay: 7, nadirEndDay: 14,
  drugs: ['Cisplatin'], confirmedWithTeam: true,
  labSchedule: [{ panels: ['CBC', 'LFT', 'KFT'], dayOffset: -1, label: 'Before chemo' }, { panels: ['CBC'], dayOffset: 10, label: 'Low-count check' }],
};

describe('symptoms', () => {
  it('fever is always call-now', () => {
    expect(symptomWarnings({ tempC: 38.2 }, null)[0].level).toBe('call_now');
  });
  it('37.6 is "call now" by default (Macmillan, CRUK)', () => {
    expect(symptomWarnings({ tempC: 37.6 }, null)[0].level).toBe('call_now');
  });
  it('a team number of 38 turns 37.6 into a recheck', () => {
    setTeamFever(38); const w = symptomWarnings({ tempC: 37.6 }, null)[0]; setTeamFever();
    expect(w.level).toBe('today'); expect(w.detail).toContain('37.5');
  });
  it('below 36 is "call now"', () => {
    expect(symptomWarnings({ tempC: 35.6 }, null)[0].level).toBe('call_now');
  });
  it('a team number outside 37 to 38 is ignored', () => {
    setTeamFever(39); expect(RULES_CONFIG.feverC).toBe(37.5); setTeamFever();
  });
});

describe('labs', () => {
  const { rows } = parseReport([
    'Absolute Neutrophil Count 0.4 x10^3/uL 2.0 - 7.0',
    'Platelet Count 0.9 Lakhs/cumm 1.5 - 4.1',
    'CEA 12.4 ng/mL < 5.0',
  ]);
  it('very low ANC + fever escalates to call now', () => {
    const w = labWarnings(rows, { recentFever: true, ci: null });
    expect(w.find(x => x.id === 'anc_severe')!.level).toBe('call_now');
  });
  it('very low ANC without fever is contact-today', () => {
    const calm = labWarnings(rows, { recentFever: false, ci: null }).find(x => x.id === 'anc_severe')!;
    expect(calm.level).toBe('watch');
    expect(calm.watchFor!.join(' ')).toContain('37.5');
  });
  it('tumour markers never alarm', () => {
    expect(labWarnings(rows, { recentFever: false, ci: null }).find(x => x.id === 'tm_cea')!.level).toBe('info');
  });
  it('check before you travel fires when chemo is near and counts are low', () => {
    const ci = cycleInfo(plan, new Date(2026, 10, 21)); // day before cycle 2
    expect(ci.daysToNextChemo).toBe(1);
    expect(labWarnings(rows, { recentFever: false, ci }).some(x => x.id === 'pre_chemo')).toBe(true);
  });
});

describe('calendar', () => {
  it('knows the nadir window', () => {
    const ci = cycleInfo(plan, new Date(2026, 10, 10));
    expect(ci.cycle).toBe(1); expect(ci.day).toBe(10); expect(ci.inNadir).toBe(true);
  });
  it('lists the pre-chemo labs', () => {
    const labs = upcomingLabs(plan, new Date(2026, 10, 15));
    expect(labs[0].label).toBe('Before chemo');
  });
});

describe('test gaps', () => {
  it('cisplatin with only a CBC on record suggests kidney tests', () => {
    const gaps = testGaps(['Cisplatin'], new Set(['CBC']));
    expect(gaps.map(g => g.panel)).toContain('KFT');
  });
});
