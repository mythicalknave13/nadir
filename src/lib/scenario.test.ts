// The judge demo scenario, end to end with the fixed rules (no AI involved).
import { describe, expect, it } from 'vitest';
import { parseReport } from './parser';
import { redact } from './redact';
import { labWarnings, symptomWarnings } from './rules';
import { addDays, cycleInfo, TEMPLATES, toISO, type TreatmentPlan } from './calendar';

const SAMPLE = `Periyar Diagnostics (Demo)
Patient Name : Mrs. Anitha Varghese   Age/Sex : 52 Y / F
UHID : PD-0048213   Mobile: 9847000123
Haemoglobin (Hb)   9.6 L   g/dL   12.0 - 15.0
Total Leucocyte Count (TLC)   1,400 L   cells/cumm   4000 - 11000
Absolute Neutrophil Count   392 L   cells/cumm   2000 - 7000
Platelet Count   0.62 L   Lakhs/cumm   1.5 - 4.1`;

describe('judge scenario: cycle 2, day 12, fever 38.4', () => {
  const today = new Date(2026, 10, 28);
  const plan: TreatmentPlan = { ...TEMPLATES[0].plan, startDate: toISO(addDays(today, -32)), drugs: ['Carboplatin'], confirmedWithTeam: true };
  const ci = cycleInfo(plan, today);
  const { rows } = parseReport(redact(SAMPLE).text.split('\n'));

  it('is in the low-count window', () => { expect(ci).toMatchObject({ cycle: 2, day: 12, inNadir: true }); });
  it('reads the values without any AI', () => { expect(rows.find(r => r.analyteId === 'anc')?.value).toBe(392); });
  it('fever in the nadir window means call now', () => {
    expect(symptomWarnings({ tempC: 38.4, chills: true }, ci)[0].level).toBe('call_now');
    expect(labWarnings(rows, { recentFever: true, ci }).some(w => w.level === 'call_now')).toBe(true);
  });
});
