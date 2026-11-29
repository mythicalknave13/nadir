import { describe, expect, it } from 'vitest';
import { nameOnReport, sameName } from './redact';

describe('wrong-patient check (device only)', () => {
  it('reads the name printed on common report layouts', () => {
    expect(nameOnReport('Meenachil Diagnostics\nPatient Name : Mrs. Meera Thomas    Age/Sex : 54 Y / F')).toBe('Meera Thomas');
    expect(nameOnReport('Name: Mr. Thomas Kurian\nLab No: 123')).toBe('Thomas Kurian');
    expect(nameOnReport('Patient: Anitha Varghese')).toBe('Anitha Varghese');
    expect(nameOnReport('Haemoglobin 12 g/dL')).toBeUndefined();
  });
  it('matches the same person, catches a different one', () => {
    expect(sameName('Meera Thomas', 'Mrs. Meera Thomas')).toBe(true);
    expect(sameName('Thomas Meera', 'meera thomas')).toBe(true);
    expect(sameName('Meera', 'Meera Thomas')).toBe(true);
    expect(sameName('Thomas Kurian', 'Meera Thomas')).toBe(false);
  });
});
