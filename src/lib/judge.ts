// Judge mode (/?judge): a fictional patient on day 12 of cycle 2 with a fever logged in the
// low-count window, so the whole flow can be seen in one click. Uses its own database (see store.ts).
import { addDays, TEMPLATES, toISO, type TreatmentPlan } from './calendar';
import { addCalculatedRows, parseReport } from './parser';
import { readPdf } from './pdf';
import { redact } from './redact';
import { getPlan, saveCheckin, savePlan, saveReport, saveSettings, getSettings, wipeAll } from './store';

export const JUDGE_PATIENT = 'Anitha Varghese'; // fictional, printed on the sample report

export async function seedJudge(force = false) {
  if (!force && (await getPlan())) return;
  if (force) await wipeAll();
  const today = new Date();
  const tpl = TEMPLATES.find(t => t.id === '21day')!;
  const plan: TreatmentPlan = { ...tpl.plan, startDate: toISO(addDays(today, -(21 + 11))), drugs: ['Carboplatin', 'Paclitaxel'], confirmedWithTeam: true };
  await savePlan(plan);
  await saveSettings({ ...(await getSettings()), lang: 'en', role: 'patient', patientName: JUDGE_PATIENT, seenIntro: true, teamName: 'Oncology day care (demo)', teamPhone: '+91 00000 00000' });

  // Read the sample report with the same on-device pipeline (no AI needed for this layout).
  const buf = await (await fetch('/samples/sample-kochi-nadir-day10.pdf')).arrayBuffer();
  const pdf = await readPdf(buf);
  const { rows } = parseReport(redact(pdf.lines.join('\n')).text.split('\n'));
  await saveReport({ id: 'judge-report', addedAt: new Date().toISOString(), collectedOn: toISO(addDays(today, -1)), fileName: 'sample-kochi-nadir-day10.pdf', rows: addCalculatedRows(rows), confirmed: true });

  // Earlier history (fictional) so the patterns screen has two cycles to compare.
  const start = addDays(today, -(21 + 11));
  const day = (cycle: number, d: number) => addDays(start, (cycle - 1) * 21 + d - 1);
  const history: [number, number, number, number, number, number][] = [
    // cycle, day, Hb g/dL, TLC cells/cumm, ANC cells/cumm, platelets lakhs/cumm
    [1, 1, 12.4, 7200, 4200, 2.6],
    [1, 10, 11.0, 2100, 820, 1.1],
    [1, 18, 11.3, 4800, 2600, 1.8],
    [2, 1, 11.6, 6500, 3900, 2.3],
  ];
  for (const [c, d, hb, tlc, anc, plt] of history) {
    const f = (v: number, lo: number, hi: number) => (v < lo ? ' L' : v > hi ? ' H' : '');
    const lines = [
      `Haemoglobin (Hb)   ${hb}${f(hb, 12, 15)}   g/dL   12.0 - 15.0`,
      `Total Leucocyte Count (TLC)   ${tlc}${f(tlc, 4000, 11000)}   cells/cumm   4000 - 11000`,
      `Absolute Neutrophil Count   ${anc}${f(anc, 2000, 7000)}   cells/cumm   2000 - 7000`,
      `Platelet Count   ${plt}${f(plt, 1.5, 4.1)}   Lakhs/cumm   1.5 - 4.1`,
      // liver test before each cycle (fictional): ALT rises into a higher NCI band before cycle 2
      ...(d === 1 ? [`SGPT (ALT)   ${c === 1 ? 22 : 49}${c === 1 ? '' : ' H'}   U/L   0 - 40`, `Serum Creatinine   0.8   mg/dL   0.6 - 1.1`] : []),
    ];
    await saveReport({ id: `judge-c${c}d${d}`, addedAt: new Date().toISOString(), collectedOn: toISO(day(c, d)), fileName: `periyar-cycle${c}-day${d}.pdf (demo)`, rows: parseReport(lines).rows, confirmed: true });
  }
  const at = (dt: Date, h = 9) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), h).toISOString();
  // Daily check-ins over both cycles (fictional), answered with the everyday questions.
  type R = Record<string, number>;
  const log: [number, number, R, { tempC?: number; weightKg?: number }?][] = [
    [1, 1, { fatigue: 0, nausea: 0, numbness_tingling: 0, mouth_sores: 0 }, { weightKg: 62.0 }],
    [1, 2, { fatigue: 1, nausea: 2, vomiting: 1 }], [1, 3, { fatigue: 2, nausea: 1 }], [1, 4, { fatigue: 2, nausea: 0, muscle_pain: 2 }],
    [1, 5, { fatigue: 1, muscle_pain: 1 }], [1, 7, { mouth_sores: 2, fatigue: 1 }], [1, 8, { mouth_sores: 2 }], [1, 9, { mouth_sores: 1, numbness_tingling: 1 }],
    [1, 11, { fatigue: 1 }, { tempC: 37.6 }], [1, 15, { fatigue: 0, mouth_sores: 0, numbness_tingling: 1 }], [1, 19, { fatigue: 0, numbness_tingling: 1 }],
    [2, 1, { fatigue: 0, nausea: 0, mouth_sores: 0, numbness_tingling: 1 }, { weightKg: 60.6 }],
    [2, 2, { fatigue: 2, nausea: 2, vomiting: 1 }], [2, 3, { fatigue: 2, nausea: 1, muscle_pain: 2 }], [2, 4, { fatigue: 2, muscle_pain: 1 }],
    [2, 6, { fatigue: 1, numbness_tingling: 2 }], [2, 7, { mouth_sores: 2 }], [2, 8, { mouth_sores: 2, numbness_tingling: 2 }], [2, 10, { fatigue: 1, mouth_sores: 1 }, { weightKg: 59.2 }],
  ];
  for (const [c, d, ratings, extra] of log) await saveCheckin({ date: toISO(day(c, d)), at: at(day(c, d)), ratings, ...(extra ?? {}) });
  await saveCheckin({ date: toISO(today), at: new Date().toISOString(), tempC: 38.4, chills: true, ratings: { fatigue: 2, nausea: 0, mouth_sores: 1, numbness_tingling: 2 }, weightKg: 58.6, note: 'Judge demo check-in' });
}
