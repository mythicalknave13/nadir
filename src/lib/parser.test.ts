import { describe, expect, it } from 'vitest';
import { parseLine, parseReport } from './parser';
import { redact } from './redact';

describe('parseLine: Indian report layouts', () => {
  it('reads haemoglobin with g/dL and range', () => {
    const r = parseLine('Haemoglobin (Hb)            9.8   L     g/dL        12.0 - 15.0')!;
    expect(r.analyteId).toBe('hb');
    expect(r.canonical).toBe(9.8);
    expect(r.flag).toBe('L');
    expect(r.refLow).toBe(12);
    expect(r.issues).toEqual([]);
  });
  it('reads TLC with Indian comma grouping', () => {
    const r = parseLine('Total Leucocyte Count (TLC)   2,100   cells/cumm   4000 - 11000')!;
    expect(r.analyteId).toBe('wbc');
    expect(r.canonical).toBe(2100);
    expect(r.flag).toBe('L');
  });
  it('converts platelets in lakhs', () => {
    const r = parseLine('Platelet Count     0.85    Lakhs/cumm    1.5 - 4.1')!;
    expect(r.analyteId).toBe('plt');
    expect(r.canonical).toBe(85000);
    expect(r.refLow).toBe(150000);
    expect(r.flag).toBe('L');
  });
  it('infers platelet unit when missing and says so', () => {
    const r = parseLine('Platelets 1,45,000')!;
    expect(r.canonical).toBe(145000);
    expect(r.unitSource).toBe('inferred');
    expect(r.issues.some(i => i.includes('inferred'))).toBe(true);
  });
  it('maps SGPT to ALT', () => {
    const r = parseLine('SGPT (ALT)       112 H     U/L     < 35')!;
    expect(r.analyteId).toBe('alt');
    expect(r.flag).toBe('H');
    expect(r.refHigh).toBe(35);
  });
  it('prefers absolute neutrophil count over neutrophil %', () => {
    const r = parseLine('Absolute Neutrophil Count   0.45   x10^3/uL   2.0 - 7.0')!;
    expect(r.analyteId).toBe('anc');
    expect(r.canonical).toBe(450);
  });
  it('does not confuse HbA1c with Hb', () => {
    expect(parseLine('HbA1c 6.1 % 4.0 - 5.6')?.analyteId).not.toBe('hb');
  });
});

describe('parseLine: UK / SI units', () => {
  it('converts creatinine µmol/L to mg/dL', () => {
    const r = parseLine('Creatinine   150   umol/L   45 - 84')!;
    expect(r.analyteId).toBe('creat');
    expect(r.canonical).toBeCloseTo(1.697, 2);
    expect(r.flag).toBe('H');
  });
  it('converts platelets ×10^9/L', () => {
    const r = parseLine('Platelets   62   x10^9/L   150 - 400')!;
    expect(r.canonical).toBe(62000);
  });
  it('reads FBC haemoglobin in g/L', () => {
    const r = parseLine('Haemoglobin   102   g/L   115 - 165')!;
    expect(r.canonical).toBeCloseTo(10.2);
  });
});

describe('parseReport', () => {
  it('calculates ANC from WBC and neutrophil % and flags it as calculated', () => {
    const { rows } = parseReport([
      'Total WBC Count   1,800  /cumm   4000-11000',
      'Neutrophils   40   %   40 - 75',
    ]);
    const anc = rows.find(r => r.analyteId === 'anc')!;
    expect(anc.canonical).toBe(720);
    expect(anc.source).toBe('calculated');
  });
  it('keeps unknown test rows with a range as generic tier-1 rows', () => {
    const { rows } = parseReport(['Ferritin   890   ng/mL   13 - 150']);
    expect(rows[0].source).toBe('generic');
    expect(rows[0].flag).toBe('H');
  });
  it('flags impossible values from extraction errors', () => {
    const r = parseLine('Haemoglobin 98 g/dL 12 - 15')!;
    expect(r.issues.some(i => i.includes('physically possible'))).toBe(true);
  });
});

describe('redact', () => {
  it('removes name, phone, IDs but keeps results', () => {
    const src = [
      'Patient Name : Mrs. Lakshmi Nair',
      'Age/Sex : 54 Y / F',
      'UHID : KTM-2291834',
      'Mobile: 9847012345',
      'Ref. By : Dr. Thomas',
      'Haemoglobin 9.8 g/dL 12.0 - 15.0',
    ].join('\n');
    const { text, removed } = redact(src);
    expect(text).not.toMatch(/Lakshmi|9847012345|2291834|Thomas/);
    expect(text).toContain('Haemoglobin 9.8 g/dL');
    expect(removed.length).toBeGreaterThan(0);
  });
});

describe('bilirubin naming', () => {
  it('reads plain "Bilirubin" (UK) as total bilirubin', () => {
    expect(parseLine('Bilirubin 34 umol/L 0 - 21')?.analyteId).toBe('bili_total');
  });
  it('never reads a direct bilirubin line as total', () => {
    expect(parseLine('Bilirubin Direct 0.3 mg/dL 0 - 0.3')?.analyteId).not.toBe('bili_total');
  });
});
