import { describe, expect, it } from 'vitest';
import { addDays, TEMPLATES, toISO, type TreatmentPlan } from './calendar';
import { parseReport } from './parser';
import { findPatterns, howItsGoing, seriesByCycle } from './patterns';
import type { CheckIn, StoredReport } from './store';

const start = new Date(2026, 9, 27);
const plan: TreatmentPlan = { ...TEMPLATES[0].plan, startDate: toISO(start), drugs: [], confirmedWithTeam: true };
const day = (c: number, d: number) => toISO(addDays(start, (c - 1) * 21 + d - 1));
const rep = (c: number, d: number, anc: number, flag = ''): StoredReport => ({
  id: `${c}-${d}`, addedAt: '', collectedOn: day(c, d), fileName: '', confirmed: true,
  rows: parseReport([`Absolute Neutrophil Count   ${anc}${flag}   cells/cumm   2000 - 7000`]).rows,
});
const reports = [rep(1, 1, 4200), rep(1, 10, 820, ' L'), rep(1, 18, 2600), rep(2, 1, 3900), rep(2, 11, 392, ' L')];
const checkins: CheckIn[] = [
  { date: day(1, 7), at: '', mouthSoresCantEat: true }, { date: day(2, 7), at: '', mouthSoresCantEat: true },
  { date: day(1, 11), at: '', tempC: 37.6 }, { date: day(2, 12), at: '', tempC: 38.4 },
];

describe('cycle patterns (no AI)', () => {
  it('places each reading on its cycle day', () => {
    const anc = seriesByCycle(plan, reports).find(s => s.id === 'anc')!;
    expect(anc.points.map(p => `${p.cycle}:${p.day}`)).toEqual(['1:1', '1:10', '1:18', '2:1', '2:11']);
  });
  const ps = findPatterns(plan, reports, checkins);
  it('finds the personal low point', () => { expect(ps.find(p => p.id.includes('nadir'))?.title).toContain('days 10 to 11'); });
  it('finds recovery', () => { expect(ps.find(p => p.id === 'anc_recovery')?.title).toContain('day 18'); });
  it('flags a deeper drop than last cycle', () => { expect(ps.some(p => p.id.includes('deeper'))).toBe(true); });
  it('merges counts with the same finding into one card', () => {
    const both = [...reports.map(r => ({ ...r, rows: [...r.rows, ...parseReport([`Platelet Count   ${r.rows[0].value > 2000 ? 2.5 : 0.8} ${r.rows[0].value > 2000 ? '' : 'L'}   Lakhs/cumm   1.5 - 4.1`]).rows] }))];
    const merged = findPatterns(plan, both, []).filter(p => p.id.includes('nadir'));
    expect(merged).toHaveLength(1);
    expect(merged[0].title).toMatch(/Neutrophils and Platelets: lowest/);
  });
  it('finds symptoms that return in each cycle', () => {
    expect(ps.find(p => p.id === 'sym_mouthSoresCantEat')?.title).toContain('day 7 in 2 cycles');
    expect(ps.find(p => p.id === 'sym_temp')?.title).toContain('days 11 to 12');
  });
  it('says nothing from a single cycle', () => {
    expect(findPatterns(plan, reports.slice(0, 3), checkins.slice(0, 1))).toHaveLength(1); // recovery only
  });

  it('picks the picture from the data: days for timing, bars for size', () => {
    expect(ps.find(p => p.kind === 'low')?.viz?.type).toBe('days');
    expect(ps.find(p => p.kind === 'change')?.viz?.type).toBe('change');
    const sym = ps.find(p => p.id === 'sym_mouthSoresCantEat')!;
    expect(sym.viz?.type === 'days' && sym.viz.rows.map(r => r.marks)).toEqual([[7], [7]]);
  });
  it('puts a deeper dip first and marks it as something to tell the team', () => {
    expect(ps[0].kind).toBe('change'); expect(ps[0].tone).toBe('tell');
  });
  it('calls a similar cycle steady, not alarming', () => {
    const calm = [...reports.slice(0, 4), rep(2, 11, 760, ' L')];
    const c = findPatterns(plan, calm, []).find(p => p.kind === 'change')!;
    expect(c.tone).toBe('steady'); expect(c.title).toContain('similar');
  });
  it('adds a "now" row when the current cycle has no data yet', () => {
    const low = findPatterns(plan, reports, [], new Date(day(3, 5))).find(p => p.kind === 'low')!;
    expect(low.viz?.type === 'days' && low.viz.rows.at(-1)).toMatchObject({ label: 'Cycle 3 (now)', now: 5 });
  });
});

describe('how it is going (rules, no AI)', () => {
  const at = (c: number, d: number) => new Date(`${day(c, d)}T12:00:00`);
  it('a recent fever outranks every pattern', () => {
    const o = howItsGoing(plan, reports, [...checkins.slice(0, 3), { date: day(2, 12), at: at(2, 12).toISOString(), tempC: 38.4 }], at(2, 12));
    expect(o.headline).toBe('Check Today first'); expect(o.points[0].tone).toBe('tell');
  });
  it('counts down to the personal low days', () => {
    const o = howItsGoing(plan, reports, [], at(3, 7));
    expect(o.points.find(p => p.text.startsWith("You're on day 7"))?.text).toMatch(/lowest around days 10 to 11, which is 3 days away/);
  });
  it('says when today is inside the low days', () => {
    expect(howItsGoing(plan, reports, [], at(3, 10)).headline).toBe("You're in your usual low-count days");
  });
  it('mentions recovery once past the low days', () => {
    expect(howItsGoing(plan, reports, [], at(3, 15)).points.some(p => p.text.includes('Last time counts were back in range by day 18'))).toBe(true);
  });
  it('warns ahead of a symptom that returns', () => {
    const o = howItsGoing(plan, reports, checkins, at(3, 5));
    expect(o.points.some(p => p.tone === 'watch' && p.text.includes('may come up soon'))).toBe(true);
  });
  it('is honest when there is not enough history', () => {
    const o = howItsGoing(plan, reports.slice(0, 2), [], at(1, 12));
    expect(o.enoughData).toBe(false); expect(o.headline).toBe('Still learning your pattern');
  });
  it('never calls it "past the low days" while still inside the team window', () => {
    const o = howItsGoing(plan, reports, [], at(3, 12));
    expect(o.points.some(p => p.text.includes('past the usual low days'))).toBe(false);
    expect(o.points.find(p => p.text.startsWith("You're on day 12"))?.tone).toBe('watch');
  });
  it('merges counts that recovered on the same day', () => {
    const both = [...reports.map(r => ({ ...r, rows: [...r.rows, ...parseReport([`Total WBC Count   ${r.rows[0].value > 2000 ? 6500 : 1500} ${r.rows[0].value > 2000 ? '' : 'L'}   cells/cumm   4000 - 11000`]).rows] }))];
    expect(findPatterns(plan, both, []).filter(p => p.kind === 'recovery')).toHaveLength(1);
  });
});

describe('everyday answers and trends (spec v1.2)', () => {
  const at = (c: number, d: number) => new Date(`${day(c, d)}T12:00:00`);
  const ck = (c: number, d: number, ratings: Record<string, number>, extra: Partial<CheckIn> = {}): CheckIn => ({ date: day(c, d), at: at(c, d).toISOString(), ratings, ...extra });
  const hist: CheckIn[] = [
    ck(1, 1, { nausea: 0, numbness_tingling: 0 }, { weightKg: 62 }), ck(1, 2, { nausea: 2, fatigue: 1 }), ck(1, 3, { nausea: 1, fatigue: 2 }), ck(1, 6, { numbness_tingling: 1 }),
    ck(2, 1, { nausea: 0 }, { weightKg: 60.5 }), ck(2, 2, { nausea: 2, fatigue: 2 }), ck(2, 3, { fatigue: 1 }), ck(2, 5, { numbness_tingling: 2 }, { weightKg: 58.6 }),
  ];
  it('finds the day each symptom peaks, with a picture of the days', () => {
    const p = findPatterns(plan, [], hist, at(2, 12)).find(x => x.id === 'peaks')!;
    const row = p.viz?.type === 'days' ? p.viz.rows.find(r => r.label === 'Nausea') : undefined;
    expect(row?.marks).toEqual([2]); expect(row?.now).toBe(12);
  });
  it('warns ahead of a peak that is due in the next few days', () => {
    expect(findPatterns(plan, [], hist, at(3, 1)).find(x => x.id === 'peak_nausea')?.tone).toBe('watch');
  });
  it('spots a symptom building up across cycles and draws it on its own scale', () => {
    const p = findPatterns(plan, [], hist, at(2, 12)).find(x => x.id === 'build_numbness_tingling')!;
    expect(p.tone).toBe('tell'); expect(p.viz?.type).toBe('levels'); expect(p.detail).toContain('build up');
  });
  it('flags weight loss in the CTCAE bands', () => {
    const p = findPatterns(plan, [], hist, at(2, 12)).find(x => x.id === 'weight_loss')!;
    expect(p.title).toMatch(/5\.5% lower/);
  });
  it('flags a symptom that has not settled just before the next cycle', () => {
    const late = [...hist, ck(2, 20, { numbness_tingling: 2 })];
    expect(findPatterns(plan, [], late, at(2, 20)).some(x => x.id === 'unsettled_numbness_tingling')).toBe(true);
  });
  it('flags a liver result moving into a higher NCI band', () => {
    const liver = (c: number, d: number, alt: number): StoredReport => ({ id: `l${c}${d}`, addedAt: '', collectedOn: day(c, d), fileName: '', confirmed: true,
      rows: parseReport([`SGPT (ALT)   ${alt}${alt > 40 ? ' H' : ''}   U/L   0 - 40`]).rows });
    const p = findPatterns(plan, [liver(1, 1, 24), liver(1, 21, 58)], [], at(2, 3)).find(x => x.id === 'lab_band_alt');
    expect(p?.tone).toBe('tell');
  });
  it('puts things to tell the team first', () => {
    const ps2 = findPatterns(plan, reports, hist, at(2, 12));
    const firstSteady = ps2.findIndex(p => p.tone === 'steady');
    expect(ps2.slice(firstSteady).some(p => p.tone === 'tell')).toBe(false);
  });
  it('summarises build-ups and changes since the last check-in in plain words', () => {
    const noWeight = hist.map(({ weightKg: _w, ...c }) => c);
    const o = howItsGoing(plan, reports, [...noWeight, ck(2, 12, { fatigue: 1 }), ck(2, 13, { fatigue: 2 })], at(2, 13));
    expect(o.points.length).toBeLessThanOrEqual(5);
    expect(o.points.some(p => p.text.includes('worse in each of your last 2 cycles'))).toBe(true);
    expect(o.points.some(p => p.text.startsWith('Tiredness went from'))).toBe(true);
  });
});

