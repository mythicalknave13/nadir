import type { Panel } from './dictionary';

export interface LabScheduleItem { panels: Panel[]; dayOffset: number; label: string }

export interface TreatmentPlan {
  startDate: string; // ISO yyyy-mm-dd, day 1 of cycle 1
  cycleLengthDays: number;
  cycles: number;
  nadirStartDay: number; // e.g. 7
  nadirEndDay: number;   // e.g. 14
  drugs: string[];
  labSchedule: LabScheduleItem[];
  confirmedWithTeam: boolean;
  feverC?: number;   // the care team's "call us at" temperature; default 37.5 °C (Macmillan, CRUK)
}

export const TEMPLATES: { id: string; name: string; plan: Omit<TreatmentPlan, 'startDate' | 'drugs' | 'confirmedWithTeam'> }[] = [
  {
    id: '21day', name: 'Every 3 weeks (21-day cycle)',
    plan: { cycleLengthDays: 21, cycles: 6, nadirStartDay: 7, nadirEndDay: 14, labSchedule: [
      { panels: ['CBC', 'LFT', 'KFT'], dayOffset: -1, label: 'Before chemo' },
      { panels: ['CBC'], dayOffset: 10, label: 'Low-count check' },
    ] },
  },
  {
    id: '14day', name: 'Every 2 weeks (14-day cycle)',
    plan: { cycleLengthDays: 14, cycles: 12, nadirStartDay: 5, nadirEndDay: 10, labSchedule: [
      { panels: ['CBC', 'LFT', 'KFT'], dayOffset: -1, label: 'Before chemo' },
    ] },
  },
  {
    id: 'weekly', name: 'Weekly',
    plan: { cycleLengthDays: 7, cycles: 12, nadirStartDay: 4, nadirEndDay: 6, labSchedule: [
      { panels: ['CBC'], dayOffset: -1, label: 'Before chemo' },
    ] },
  },
];

const DAY = 86400000;
export const parseISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween = (a: Date, b: Date) => Math.round((parseISO(toISO(b)).getTime() - parseISO(toISO(a)).getTime()) / DAY);

export interface CycleInfo {
  cycle: number;          // 1-based; 0 = before treatment; > cycles = finished
  day: number;            // day within cycle, 1-based
  inNadir: boolean;
  onTreatment: boolean;
  nextChemo: Date | null;
  daysToNextChemo: number | null;
}

export function cycleInfo(plan: TreatmentPlan, today: Date): CycleInfo {
  const start = parseISO(plan.startDate);
  const diff = daysBetween(start, today);
  if (diff < 0) return { cycle: 0, day: 0, inNadir: false, onTreatment: false, nextChemo: start, daysToNextChemo: -diff };
  const cycle = Math.floor(diff / plan.cycleLengthDays) + 1;
  const day = (diff % plan.cycleLengthDays) + 1;
  const finished = cycle > plan.cycles;
  const next = finished ? null : (cycle < plan.cycles ? addDays(start, cycle * plan.cycleLengthDays) : null);
  return {
    cycle, day,
    inNadir: !finished && day >= plan.nadirStartDay && day <= plan.nadirEndDay,
    onTreatment: !finished || daysBetween(addDays(start, plan.cycles * plan.cycleLengthDays), today) < 30,
    nextChemo: next, daysToNextChemo: next ? daysBetween(today, next) : null,
  };
}

export interface LabDue { date: Date; cycle: number; panels: Panel[]; label: string }

export function upcomingLabs(plan: TreatmentPlan, from: Date, horizonDays = 21): LabDue[] {
  const start = parseISO(plan.startDate);
  const out: LabDue[] = [];
  for (let c = 1; c <= plan.cycles; c++) {
    const cycleStart = addDays(start, (c - 1) * plan.cycleLengthDays);
    for (const item of plan.labSchedule) {
      // "before chemo" (negative offset) is relative to that cycle's day 1; positive offsets are day N of the cycle
      const date = item.dayOffset < 0 ? addDays(cycleStart, item.dayOffset) : addDays(cycleStart, item.dayOffset - 1);
      const d = daysBetween(from, date);
      if (d >= 0 && d <= horizonDays) out.push({ date, cycle: c, panels: item.panels, label: item.label });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Calendar events as .ics so reminders work even when the app isn't open. */
export function toICS(plan: TreatmentPlan): string {
  const start = parseISO(plan.startDate);
  const fmt = (d: Date) => toISO(d).replace(/-/g, '');
  const ev: string[] = [];
  for (let c = 1; c <= plan.cycles; c++) {
    const cs = addDays(start, (c - 1) * plan.cycleLengthDays);
    ev.push(vevent(`chemo-${c}`, fmt(cs), `Chemo cycle ${c}`));
    for (const item of plan.labSchedule) {
      const d = item.dayOffset < 0 ? addDays(cs, item.dayOffset) : addDays(cs, item.dayOffset - 1);
      ev.push(vevent(`lab-${c}-${item.dayOffset}`, fmt(d), `Blood test: ${item.panels.join(', ')} (${item.label})`));
    }
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nadir//EN', ...ev, 'END:VCALENDAR'].join('\r\n');
}
const vevent = (uid: string, date: string, summary: string) =>
  ['BEGIN:VEVENT', `UID:${uid}@nadir`, `DTSTAMP:${date}T000000Z`, `DTSTART;VALUE=DATE:${date}`, `SUMMARY:${summary}`, 'BEGIN:VALARM', 'TRIGGER:-PT12H', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, 'END:VALARM', 'END:VEVENT'].join('\r\n');
