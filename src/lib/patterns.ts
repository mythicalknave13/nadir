// Cycle patterns: worked out on the device from the person's own history, with plain arithmetic.
// No AI, no network. Patterns are for discussing with the care team; they never raise alerts.
import { cycleInfo, parseISO, type TreatmentPlan } from './calendar';
import { BY_ID } from './dictionary';
import type { CheckIn, StoredReport } from './store';
import { RULES_CONFIG, type SymptomEntry } from './rules';
import { SYMPTOM_LABEL } from './symptoms';

export interface Point { cycle: number; day: number; value: number; date: string; low: boolean }
export interface Series { id: string; name: string; unit: string; points: Point[]; refLow: number | null }
/** How a finding should feel to the patient: steady (expected), watch (take care), tell (mention to the team). */
export type Tone = 'steady' | 'watch' | 'tell';
export type PatternKind = 'low' | 'recovery' | 'change' | 'symptom';
/** The engine picks the picture from the shape of the data; the screen only draws it. */
export type Viz =
  | { type: 'days'; length: number; window?: [number, number]; rows: { label: string; marks: number[]; span?: [number, number]; now?: number }[] }
  | { type: 'change'; items: { label: string; from: number; to: number; fromLabel: string; toLabel: string; unit: string }[] };
export interface Pattern { id: string; kind: PatternKind; tone: Tone; title: string; detail: string; evidence: string[]; viz?: Viz }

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

export function findPatterns(plan: TreatmentPlan, reports: StoredReport[], checkins: CheckIn[], today: Date = new Date()): Pattern[] {
  const out: Pattern[] = [];
  const series = seriesByCycle(plan, reports);
  const now = cycleInfo(plan, today);
  const nowCycle = now.cycle >= 1 && now.cycle <= plan.cycles ? now.cycle : null;
  const len = plan.cycleLengthDays;
  const win: [number, number] = [plan.nadirStartDay, plan.nadirEndDay];
  /** Day rows for the cycles in the data, plus a "now" row when the current cycle has no data yet. */
  const dayRows = (byCycle: Map<number, { marks: number[]; span?: [number, number] }>) => {
    const rows = [...byCycle.entries()].sort((a, b) => a[0] - b[0]).map(([c, r]) => ({ label: `Cycle ${c}`, ...r, now: c === nowCycle ? now.day : undefined }));
    if (nowCycle && !byCycle.has(nowCycle)) rows.push({ label: `Cycle ${nowCycle} (now)`, marks: [], now: now.day });
    return rows;
  };

  const lows: { s: Series; mins: Point[] }[] = [];
  for (const s of series) {
    const cycles = [...new Set(s.points.map(p => p.cycle))];
    const mins = cycles.map(c => s.points.filter(p => p.cycle === c).reduce((m, p) => (p.value < m.value ? p : m))).filter(m => m.day > 1);
    const lowMins = mins.filter(m => m.low);
    lows.push({ s, mins: lowMins });
    if (lowMins.length >= 2) {
      const outside = lowMins.some(m => m.day < win[0] || m.day > win[1]);
      out.push({
        id: `${s.id}_nadir`, kind: 'low', tone: 'steady', title: `${s.name}: lowest on ${dayRange(lowMins.map(m => m.day))} of each cycle`,
        detail: `Your team's plan expects the low point around days ${win[0]} to ${win[1]}. Your own readings agree${outside ? ' only partly, so it is worth mentioning' : ''}.`,
        evidence: lowMins.map(m => `Cycle ${m.cycle}, day ${m.day}: ${fmt(m.value)} ${s.unit}`),
        viz: { type: 'days', length: len, window: win, rows: dayRows(new Map(lowMins.map(m => [m.cycle, { marks: [m.day] }]))) },
      });
    }
    const recov = lowMins.map(m => ({ m, r: s.points.find(p => p.cycle === m.cycle && p.day > m.day && !p.low) })).filter((x): x is { m: Point; r: Point } => !!x.r);
    if (recov.length >= 1) {
      out.push({
        id: `${s.id}_recovery`, kind: 'recovery', tone: 'steady', title: `${s.name}: back in range by ${dayRange(recov.map(x => x.r.day))}`,
        detail: 'This is when your counts have recovered so far. It can change from cycle to cycle.',
        evidence: recov.map(x => `Cycle ${x.r.cycle}, day ${x.r.day}: ${fmt(x.r.value)} ${s.unit}`),
        viz: { type: 'days', length: len, rows: dayRows(new Map(recov.map(x => [x.m.cycle, { marks: [x.m.day, x.r.day], span: [x.m.day, x.r.day] as [number, number] }]))) },
      });
    }
    // compare each cycle's low with the one before: deeper (tell), milder or similar (steady)
    for (let i = 1; i < lowMins.length; i++) {
      const a = lowMins[i - 1], b = lowMins[i];
      const kind = b.value < a.value * 0.75 ? 'deeper' : b.value > a.value * 1.25 ? 'milder' : 'similar';
      const title = kind === 'deeper' ? `dropped further in cycle ${b.cycle} than in cycle ${a.cycle}`
        : kind === 'milder' ? `a milder dip in cycle ${b.cycle} than in cycle ${a.cycle}` : `a similar low in cycles ${a.cycle} and ${b.cycle}`;
      out.push({
        id: `${s.id}_${kind}_${b.cycle}`, kind: 'change', tone: kind === 'deeper' ? 'tell' : 'steady', title: `${s.name}: ${title}`,
        detail: kind === 'deeper' ? 'A deeper dip than last time is worth telling your team before the next cycle.'
          : kind === 'milder' ? 'Your low point was less deep this time.' : 'Your counts are following much the same path as last cycle.',
        evidence: [`Cycle ${a.cycle} low: ${fmt(a.value)} ${s.unit} (day ${a.day})`, `Cycle ${b.cycle} low: ${fmt(b.value)} ${s.unit} (day ${b.day})`],
        viz: { type: 'change', items: [{ label: s.name, from: a.value, to: b.value, fromLabel: `Cycle ${a.cycle}`, toLabel: `Cycle ${b.cycle}`, unit: s.unit }] },
      });
    }
  }

  // Merge counts that share the same finding into one card (e.g. all counts lowest on days 10 to 11).
  const merged: Pattern[] = [];
  const KINDS = ['nadir', 'deeper', 'milder', 'similar', 'recovery'] as const;
  for (const kind of KINDS) {
    const group = new Map<string, Pattern[]>();
    for (const p of out.filter(p => p.id.includes(`_${kind}`))) {
      const key = p.title.slice(p.title.indexOf(':') + 2);
      group.set(key, [...(group.get(key) ?? []), p]);
    }
    for (const [key, ps] of group) {
      if (ps.length === 1) { merged.push(ps[0]); continue; }
      const names = ps.map(p => p.title.slice(0, p.title.indexOf(':')));
      const list = names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
      let viz: Viz | undefined;
      if (ps[0].viz?.type === 'change') viz = { type: 'change', items: ps.flatMap(p => (p.viz as Extract<Viz, { type: 'change' }>).items) };
      else if (ps[0].viz?.type === 'days') {
        const rows = new Map<string, Extract<Viz, { type: 'days' }>['rows'][number]>();
        for (const p of ps) for (const r of (p.viz as Extract<Viz, { type: 'days' }>).rows) {
          const cur = rows.get(r.label);
          rows.set(r.label, cur ? { ...cur, marks: [...new Set([...cur.marks, ...r.marks])].sort((x, y) => x - y) } : { ...r });
        }
        viz = { ...(ps[0].viz as Extract<Viz, { type: 'days' }>), rows: [...rows.values()] };
      }
      merged.push({ ...ps[0], id: `${kind}_${key}`, title: `${list}: ${key}`, viz, evidence: ps.flatMap((p, i) => p.evidence.map(e => `${names[i]}, ${e[0].toLowerCase()}${e.slice(1)}`)) });
    }
  }
  const rest = out.filter(p => !KINDS.some(k => p.id.includes(`_${k}`)));
  out.length = 0;
  // most useful first: things to tell the team, when counts are lowest, how this cycle compares, recovery
  out.push(...merged.filter(p => p.tone === 'tell'), ...merged.filter(p => p.kind === 'low'), ...merged.filter(p => p.kind === 'change' && p.tone !== 'tell'), ...merged.filter(p => p.kind === 'recovery'), ...rest);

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
    // coming up soon in the current cycle? then it is something to watch for
    const soon = nowCycle != null && Math.min(...first) - now.day >= 0 && Math.min(...first) - now.day <= 3;
    out.push({
      id: `sym_${k}`, kind: 'symptom', tone: soon ? 'watch' : 'steady', title: `${label}: started around ${dayRange(first)} in ${cycles.size} cycles`,
      detail: 'If it follows the same pattern, you may be able to plan for it. Ask your team what to do before it starts next time.',
      evidence: [...cycles].sort().map(c => `Cycle ${c}: from day ${Math.min(...hits.filter(h => h.cycle === c).map(h => h.day))}`),
      viz: { type: 'days', length: len, rows: dayRows(new Map([...cycles].map(c => [c, { marks: hits.filter(h => h.cycle === c).map(h => h.day).sort((x, y) => x - y) }]))) },
    });
  }
  return out;
}

export interface Overview { tone: Tone; headline: string; points: { text: string; tone: Tone }[]; enoughData: boolean }

/**
 * "How it's going": a few plain sentences built by rules from the person's own history and today's cycle day.
 * No AI, so nothing can be invented. It describes the past and where today sits against it; it never predicts or advises treatment.
 */
export function howItsGoing(plan: TreatmentPlan, reports: StoredReport[], checkins: CheckIn[], today: Date = new Date()): Overview {
  const ps = findPatterns(plan, reports, checkins, today);
  const hist = historySummary(plan, reports, checkins);
  const ci = cycleInfo(plan, today);
  const inCourse = ci.cycle >= 1 && ci.cycle <= plan.cycles;
  const points: Overview['points'] = [];

  // Safety first: a recent fever outranks any pattern.
  const fever = checkins.some(c => (c.tempC ?? 0) >= RULES_CONFIG.feverC && today.getTime() - new Date(c.at || c.date).getTime() < 48 * 3600e3);
  if (fever) points.push({ tone: 'tell', text: 'A fever was logged in the last two days. Follow the warning on Today first.' });

  // Where today sits against the personal low days (or the plan's, if there is no history yet).
  const low = ps.find(p => p.kind === 'low');
  const lowDays = low?.viz?.type === 'days' ? low.viz.rows.flatMap(r => r.marks) : [];
  const [lo, hi] = lowDays.length ? [Math.min(...lowDays), Math.max(...lowDays)] : [plan.nadirStartDay, plan.nadirEndDay];
  const whose = lowDays.length ? 'In past cycles your counts were lowest' : 'Your team expects counts to be lowest';
  if (inCourse) {
    if (ci.day < lo) points.push({ tone: lo - ci.day <= 3 ? 'watch' : 'steady', text: `You're on day ${ci.day}. ${whose} around ${lo === hi ? `day ${lo}` : `days ${lo} to ${hi}`}, ${lo - ci.day === 1 ? 'which starts tomorrow' : `which is ${lo - ci.day} days away`}.` });
    else if (ci.day <= hi) points.push({ tone: 'watch', text: `You're on day ${ci.day}, inside the days when ${lowDays.length ? 'your counts were lowest before' : 'counts are expected to be lowest'}. Take extra care to avoid infection.` });
    // never sound reassuring while still inside the team's expected low window, whatever the personal history says
    else if (ci.day <= plan.nadirEndDay) points.push({ tone: 'watch', text: `You're on day ${ci.day}. Your counts were lowest around ${lo === hi ? `day ${lo}` : `days ${lo} to ${hi}`} before, but you're still inside the low-count window your team expects (days ${plan.nadirStartDay} to ${plan.nadirEndDay}). Keep taking extra care.` });
    else {
      const rec = ps.find(p => p.kind === 'recovery');
      points.push({ tone: 'steady', text: `You're on day ${ci.day}, past the usual low days.${rec ? ` ${rec.title.split(': ')[1].replace(/^back/, 'Last time counts were back')}.` : ''}` });
    }
  }

  // How the latest cycle compares with the one before.
  const changes = ps.filter(p => p.kind === 'change');
  const deeper = changes.filter(p => p.tone === 'tell');
  if (deeper.length) points.push({ tone: 'tell', text: `${deeper.map(p => p.title.split(':')[0]).join(' and ')} dipped deeper this cycle than last. Mention it at your next visit.` });
  else if (changes.length) points.push({ tone: 'steady', text: changes.some(p => p.id.includes('milder')) ? 'Your latest low was milder than the cycle before.' : 'This cycle is following much the same path as the last one.' });

  // Symptoms that tend to come back, most relevant first.
  for (const p of ps.filter(p => p.kind === 'symptom').sort((a, b) => (a.tone === 'watch' ? -1 : 0) - (b.tone === 'watch' ? -1 : 0)).slice(0, 2)) {
    points.push({ tone: p.tone, text: `${p.title.split(':')[0]} started around ${p.title.split('around ')[1].replace(/ in \d+ cycles$/, '')} in past cycles${p.tone === 'watch' ? ', so it may come up soon' : ''}.` });
  }

  const enoughData = ps.length > 0;
  if (!enoughData) points.push({ tone: 'steady', text: hist.reports === 0 ? 'Add a lab report to start seeing your own patterns.' : `So far: ${hist.reports} report${hist.reports === 1 ? '' : 's'} across ${hist.cycles} cycle${hist.cycles === 1 ? '' : 's'}. Patterns appear once there are readings from two cycles.` });

  const tone: Tone = points.some(p => p.tone === 'tell') ? 'tell' : points.some(p => p.tone === 'watch') ? 'watch' : 'steady';
  const headline = fever ? 'Check Today first'
    : !enoughData ? 'Still learning your pattern'
    : inCourse && ci.day >= Math.min(lo, plan.nadirStartDay) && ci.day <= Math.max(hi, plan.nadirEndDay) ? "You're in your usual low-count days"
    : deeper.length ? 'Mostly as before, with one thing to mention'
    : tone === 'watch' ? 'A few things to watch for'
    : 'Following your usual pattern';
  return { tone, headline, points, enoughData };
}

export function historySummary(plan: TreatmentPlan, reports: StoredReport[], checkins: CheckIn[]) {
  const cycles = new Set<number>();
  for (const r of reports.filter(x => x.confirmed)) { const c = cycleInfo(plan, parseISO(r.collectedOn)).cycle; if (c >= 1) cycles.add(c); }
  for (const c of checkins) { const k = cycleInfo(plan, parseISO(c.date)).cycle; if (k >= 1) cycles.add(k); }
  return { reports: reports.filter(x => x.confirmed).length, checkins: checkins.length, cycles: cycles.size };
}
