import { describe, expect, it } from 'vitest';
import { addDays, TEMPLATES, toISO, type TreatmentPlan } from './calendar';
import { parseReport } from './parser';
import { findPatterns, seriesByCycle } from './patterns';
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
});
