// Cycle patterns: worked out on the device from the person's own history, with plain arithmetic.
// No AI, no network. Patterns are for discussing with the care team; they never raise alerts.
import { cycleInfo, parseISO, type TreatmentPlan } from './calendar';
import { BY_ID } from './dictionary';
import type { CheckIn, StoredReport } from './store';
import { RULES_CONFIG, type SymptomEntry } from './rules';
import { SYMPTOM_LABEL } from './symptoms';

export interface Point { cycle: number; day: number; value: number; date: string; low: boolean }
export interface Series { id: string; name: string; unit: string; points: Point[]; refLow: number | null }
export interface Pattern { id: string; title: string; detail: string; evidence: string[] }

export const PATTERN_ANALYTES = ['anc', 'plt', 'hb', 'wbc'] as const;

export function seriesByCycle(plan: TreatmentPlan, reports: StoredReport[]): Series[] {
  return PATTERN_ANALYTES.map(id => {
    const a = BY_ID[id];
    let refLow: number | null = null;
    const points: Point[] = [];
    for (const r of reports.filter(x => x.confirmed)) {
      const row = r.rows.find(x => x.analyteId === id);
      if (!row || row.canonical == null) continue;
      const ci = cycleInfo(plan, parseISO(r.collectedOn));
      if (ci.cycle < 1 || ci.cycle > plan.cycles) continue;
      // lab's own lower limit, converted to the canonical unit using the row's own scale
      if (row.refLow != null && row.value) refLow ??= row.refLow * (row.canonical / row.value);
      points.push({ cycle: ci.cycle, day: ci.day, value: row.canonical, date: r.collectedOn, low: row.flag === 'L' || (row.refLow != null && row.value < row.refLow) });
    }
    points.sort((x, y) => x.cycle - y.cycle || x.day - y.day);
    return { id, name: a.name.split(' (')[0], unit: a.canonicalUnit, points, refLow };
  }).filter(s => s.points.length > 0);
}

const fmt = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v * 10) / 10));
const dayRange = (days: number[]) => { const lo = Math.min(...days), hi = Math.max(...days); return lo === hi ? `day ${lo}` : `days ${lo} to ${hi}`; };

export function findPatterns(plan: TreatmentPlan, reports: StoredReport[], checkins: CheckIn[]): Pattern[] {
  const out: Pattern[] = [];
  const series = seriesByCycle(plan, reports);

  for (const s of series) {
    const cycles = [...new Set(s.points.map(p => p.cycle))];
    // lowest point in each cycle (only cycles with a reading after day 1)
    const mins = cycles.map(c => s.points.filter(p => p.cycle === c).reduce((m, p) => (p.value < m.value ? p : m))).filter(m => m.day > 1);
    const lowMins = mins.filter(m => m.low);
    if (lowMins.length >= 2) {
      out.push({
        id: `${s.id}_nadir`, title: `${s.name}: lowest on ${dayRange(lowMins.map(m => m.day))} of each cycle`,
        detail: `Your team's plan expects the low point around days ${plan.nadirStartDay} to ${plan.nadirEndDay}. Your own readings agree${lowMins.some(m => m.day < plan.nadirStartDay || m.day > plan.nadirEndDay) ? ' only partly, so it is worth mentioning' : ''}.`,
        evidence: lowMins.map(m => `Cycle ${m.cycle}, day ${m.day}: ${fmt(m.value)} ${s.unit}`),
      });
    }
    // recovery: first in-range reading after the low point, within the same cycle
    const recov = lowMins.map(m => s.points.find(p => p.cycle === m.cycle && p.day > m.day && !p.low)).filter((p): p is Point => !!p);
    if (recov.length >= 1 && lowMins.length >= 1) {
      out.push({
        id: `${s.id}_recovery`, title: `${s.name}: back in range by ${dayRange(recov.map(r => r.day))}`,
        detail: 'This is when your counts have recovered so far. It can change from cycle to cycle.',
        evidence: recov.map(r => `Cycle ${r.cycle}, day ${r.day}: ${fmt(r.value)} ${s.unit}`),
      });
    }
    // deeper drop than the previous cycle (more than a quarter lower)
    for (let i = 1; i < lowMins.length; i++) {
      const a = lowMins[i - 1], b = lowMins[i];
      if (b.value < a.value * 0.75) {
        out.push({
          id: `${s.id}_deeper_${b.cycle}`, title: `${s.name}: dropped further in cycle ${b.cycle} than in cycle ${a.cycle}`,
          detail: 'A deeper dip than last time is worth telling your team before the next cycle.',
          evidence: [`Cycle ${a.cycle} low: ${fmt(a.value)} ${s.unit} (day ${a.day})`, `Cycle ${b.cycle} low: ${fmt(b.value)} ${s.unit} (day ${b.day})`],
        });
      }
    }
  }

  // Merge counts that share the same finding into one card (e.g. all counts lowest on days 10 to 11).
  const merged: Pattern[] = [];
  for (const kind of ['nadir', 'deeper'] as const) {
    const group = new Map<string, Pattern[]>();
    for (const p of out.filter(p => p.id.includes(`_${kind}`))) {
      const key = p.title.slice(p.title.indexOf(':') + 2);
      group.set(key, [...(group.get(key) ?? []), p]);
    }
    for (const [key, ps] of group) {
      if (ps.length === 1) { merged.push(ps[0]); continue; }
      const names = ps.map(p => p.title.slice(0, p.title.indexOf(':')));
      const list = names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
      merged.push({ id: `${kind}_${key}`, title: `${list}: ${key}`, detail: ps[0].detail, evidence: ps.flatMap((p, i) => p.evidence.map(e => `${names[i]}, ${e[0].toLowerCase()}${e.slice(1)}`)) });
    }
  }
  const rest = out.filter(p => !p.id.includes('_nadir') && !p.id.includes('_deeper'));
  out.length = 0;
  // most useful first: when counts are lowest, deeper drops, recovery
  out.push(...merged.filter(p => p.id.includes('nadir')), ...merged.filter(p => p.id.includes('deeper')), ...rest);

  // symptoms that came back in more than one cycle, and when
  const byKey = new Map<string, { cycle: number; day: number }[]>();
  for (const c of checkins) {
    const ci = cycleInfo(plan, parseISO(c.date));
    if (ci.cycle < 1 || ci.cycle > plan.cycles) continue;
    const keys = (Object.keys(SYMPTOM_LABEL) as (keyof SymptomEntry)[]).filter(k => k !== 'feverMedsTaken' && c[k] === true) as string[];
    if ((c.tempC ?? 0) >= RULES_CONFIG.recheckLowC) keys.push('temp');
    for (const k of keys) {
      const arr = byKey.get(k) ?? [];
      if (!arr.some(x => x.cycle === ci.cycle && x.day === ci.day)) arr.push({ cycle: ci.cycle, day: ci.day });
      byKey.set(k, arr);
    }
  }
  for (const [k, hits] of byKey) {
    const cycles = new Set(hits.map(h => h.cycle));
    if (cycles.size < 2) continue;
    const first = [...cycles].map(c => Math.min(...hits.filter(h => h.cycle === c).map(h => h.day)));
    const label = k === 'temp' ? `A temperature of ${RULES_CONFIG.recheckLowC} °C or more` : SYMPTOM_LABEL[k as keyof SymptomEntry];
    out.push({
      id: `sym_${k}`, title: `${label}: started around ${dayRange(first)} in ${cycles.size} cycles`,
      detail: 'If it follows the same pattern, you may be able to plan for it. Ask your team what to do before it starts next time.',
      evidence: [...cycles].sort().map(c => `Cycle ${c}: from day ${Math.min(...hits.filter(h => h.cycle === c).map(h => h.day))}`),
    });
  }
  return out;
}

export function historySummary(plan: TreatmentPlan, reports: StoredReport[], checkins: CheckIn[]) {
  const cycles = new Set<number>();
  for (const r of reports.filter(x => x.confirmed)) { const c = cycleInfo(plan, parseISO(r.collectedOn)).cycle; if (c >= 1) cycles.add(c); }
  for (const c of checkins) { const k = cycleInfo(plan, parseISO(c.date)).cycle; if (k >= 1) cycles.add(k); }
  return { reports: reports.filter(x => x.confirmed).length, checkins: checkins.length, cycles: cycles.size };
}
