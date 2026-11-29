import { useMemo, useState } from 'react';
import type { TreatmentPlan } from '../lib/calendar';
import type { CheckIn, StoredReport } from '../lib/store';
import { findPatterns, historySummary, howItsGoing, seriesByCycle, type Pattern, type PatternKind, type Series, type Tone, type Viz } from '../lib/patterns';

const CYCLE_COLOURS = ['#AEAEB2', 'var(--tint)', '#FF9500', '#007AFF', '#AF52DE', '#FF2D55'];
const TONE: Record<Tone, { label: string; fg: string; bg: string }> = {
  steady: { label: 'As expected', fg: 'var(--ok)', bg: 'var(--ok-bg)' },
  watch: { label: 'Take care', fg: 'var(--amber)', bg: 'var(--amber-bg)' },
  tell: { label: 'Tell your team', fg: 'var(--blue)', bg: 'var(--blue-bg)' },
};
const KIND: Record<PatternKind, { label: string; mark: string }> = {
  low: { label: 'When counts are lowest', mark: '#FF3B30' },
  change: { label: 'Compared with last cycle', mark: 'var(--tint)' },
  recovery: { label: 'Recovery', mark: '#34C759' },
  symptom: { label: 'How you have felt', mark: '#FF9500' },
  buildup: { label: 'Building up over cycles', mark: 'var(--blue)' },
  weight: { label: 'Weight', mark: 'var(--tint)' },
  lab: { label: 'Liver and kidney results', mark: 'var(--tint)' },
};

/** The Patterns tab. Everything here is worked out with plain arithmetic on this device: no AI, nothing sent. */
export function Patterns({ plan, reports, checkins, goReports }: { plan: TreatmentPlan; reports: StoredReport[]; checkins: CheckIn[]; goReports: () => void }) {
  const today = useMemo(() => new Date(), []);
  const series = useMemo(() => seriesByCycle(plan, reports), [plan, reports]);
  const patterns = useMemo(() => findPatterns(plan, reports, checkins, today), [plan, reports, checkins, today]);
  const overview = useMemo(() => howItsGoing(plan, reports, checkins, today), [plan, reports, checkins, today]);
  const hist = historySummary(plan, reports, checkins);
  const [pick, setPick] = useState<string>('anc');
  const [copied, setCopied] = useState(false);
  const s = series.find(x => x.id === pick) ?? series[0];

  const copy = async () => {
    const text = [`Nadir summary (${today.toLocaleDateString()}), from ${hist.reports} reports and ${hist.checkins} check-ins across ${hist.cycles} cycles.`, '',
      ...patterns.flatMap(p => [`• ${p.title}`, ...p.evidence.map(e => `    ${e}`)]), '', 'Worked out on my device from my own records. Not a diagnosis.'].join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* clipboard blocked */ }
  };

  return (
    <div>
      <section className={`card overview tone-${overview.tone}`} aria-labelledby="hig">
        <span className="eyebrow">How it's going</span>
        <h2 id="hig">{overview.headline}</h2>
        <ul className="overview-points">
          {overview.points.map((p, i) => <li key={i}><span className="tone-dot" style={{ background: TONE[p.tone].fg }} aria-hidden />{p.text}</li>)}
        </ul>
        <p className="muted small-print">From {hist.reports} report{hist.reports === 1 ? '' : 's'} and {hist.checkins} check-in{hist.checkins === 1 ? '' : 's'}. Worked out on this device by fixed rules, no AI.</p>
        {hist.reports === 0 && <button className="btn small" onClick={goReports}>Add a lab report</button>}
      </section>

      {series.length > 0 && s && (
        <section className="card">
          <div className="segmented" role="group" aria-label="Choose a blood count">
            {series.map(x => <button key={x.id} className={x.id === s.id ? 'on' : ''} aria-pressed={x.id === s.id} onClick={() => setPick(x.id)}>{x.name}</button>)}
          </div>
          <CycleChart plan={plan} s={s} />
        </section>
      )}

      {patterns.length > 0 && <>
        <h3 className="section-title">What your history shows</h3>
        {patterns.map(p => <PatternCard key={p.id} p={p} />)}
        <button className="btn secondary block" onClick={copy} style={{ marginBottom: 10 }}>{copied ? 'Copied. Paste it into a message or note.' : 'Copy for my doctor'}</button>
      </>}
      <p className="muted footnote">Patterns describe your past cycles to help you talk with your team. They never decide warnings and don't predict what will happen.</p>
    </div>
  );
}

function PatternCard({ p }: { p: Pattern }) {
  const k = KIND[p.kind];
  const t = p.tone === 'steady' && p.kind === 'symptom' ? { ...TONE.steady, label: 'Seen before', fg: 'var(--ink-2)', bg: 'var(--grey-bg)' } : p.tone === 'steady' && p.kind === 'change' ? { ...TONE.steady, label: 'Steady' } : TONE[p.tone];
  const [name, finding] = p.title.includes(': ') ? [p.title.slice(0, p.title.indexOf(': ')), p.title.slice(p.title.indexOf(': ') + 2)] : ['', p.title];
  return (
    <article className="card pattern-card">
      <div className="spread"><span className="eyebrow">{k.label}</span><span className="pill" style={{ background: t.bg, color: t.fg }}>{t.label}</span></div>
      <h3 style={{ marginTop: 6 }}>{finding.charAt(0).toUpperCase() + finding.slice(1)}</h3>
      {name && <p className="muted" style={{ margin: '2px 0 0' }}>{name}</p>}
      {p.viz && <VizView viz={p.viz} kind={p.kind} />}
      <p style={{ marginBottom: 0 }}>{p.detail}</p>
      <details className="readings"><summary>See the readings</summary><ul>{p.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul>{p.source && <p className="source">Source: {p.source}</p>}</details>
    </article>
  );
}

function VizView({ viz, kind }: { viz: Viz; kind: PatternKind }) {
  if (viz.type === 'change') return <ChangeViz items={viz.items} tone={kind} />;
  if (viz.type === 'levels') return <LevelsViz viz={viz} />;
  return <DaysViz viz={viz} kind={kind} />;
}

/** One bar per cycle on the question's own answer scale (e.g. No / Mild / Hard to do things / Need help). */
function LevelsViz({ viz }: { viz: Extract<Viz, { type: 'levels' }> }) {
  const max = viz.scale.length - 1;
  return (
    <div className="change-viz" role="img" aria-label={viz.items.map(i => `${i.label}: ${viz.scale[i.value]}`).join(', ')}>
      {viz.items.map((it, k) => <div key={k} className="bar-row levels"><span>{it.label}</span><span className="bar"><span style={{ width: `${Math.max(4, (it.value / max) * 100)}%`, background: k === viz.items.length - 1 ? 'var(--blue)' : '#C7C7CC' }} /></span><span className="val">{viz.scale[it.value]}</span></div>)}
    </div>
  );
}

/** One strip per cycle, day 1 to the last day. Dots are the days that matter; a band shows a stretch; a tick shows today. */
function DaysViz({ viz, kind }: { viz: Extract<Viz, { type: 'days' }>; kind: PatternKind }) {
  const W = 340, LBL = 96, R = 6, rowH = 30;
  const nows = [...new Set(viz.rows.map(r => r.now).filter((n): n is number => n != null))];
  const oneNow = nows.length === 1 && viz.rows.length > 1 ? nows[0] : null; // same "today" on every row: draw it once
  const TOP = oneNow ? 14 : 0;
  const H = viz.rows.length * rowH + 20 + TOP;
  const x = (d: number) => LBL + ((d - 0.5) / viz.length) * (W - LBL - R);
  const cell = (W - LBL - R) / viz.length;
  const mark = KIND[kind].mark;
  const desc = viz.rows.map(r => `${r.label}: ${r.marks.length ? `day ${r.marks.join(', ')}` : 'no readings yet'}${r.now ? `, today is day ${r.now}` : ''}`).join('. ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={desc} style={{ display: 'block', margin: '12px 0 4px', maxWidth: 520 }}>
      {viz.window && <rect x={LBL + (viz.window[0] - 1) * cell} y={TOP} width={(viz.window[1] - viz.window[0] + 1) * cell} height={viz.rows.length * rowH} rx="4" fill="var(--sand-soft)" />}
      {oneNow && <g><line x1={x(oneNow)} x2={x(oneNow)} y1={TOP - 2} y2={TOP + viz.rows.length * rowH} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="3 2" /><text x={x(oneNow)} y={10} fontSize="9" textAnchor="middle" fill="var(--ink)">today</text></g>}
      {viz.rows.map((r, i) => {
        const cy = TOP + i * rowH + rowH / 2;
        return <g key={r.label}>
          <text x={0} y={cy + 4} fontSize="11" fill={r.now ? 'var(--ink)' : 'var(--muted)'} fontWeight={r.now ? 600 : 400}>{r.label}</text>
          <line x1={LBL} x2={W - R} y1={cy} y2={cy} stroke="#D1D1D6" strokeWidth="4" strokeLinecap="round" />
          {r.span && <line x1={x(r.span[0])} x2={x(r.span[1])} y1={cy} y2={cy} stroke={kind === 'recovery' ? '#34C759' : '#FF9500'} strokeOpacity="0.4" strokeWidth="8" strokeLinecap="round" />}
          {r.marks.map((d, k) => <circle key={k} cx={x(d)} cy={cy} r="6" fill={kind === 'recovery' && k === r.marks.length - 1 ? '#34C759' : kind === 'recovery' ? '#FF3B30' : mark} stroke="#fff" strokeWidth="2" />)}
          {r.now && !oneNow && <g><line x1={x(r.now)} x2={x(r.now)} y1={cy - 11} y2={cy + 11} stroke="var(--ink)" strokeWidth="2" /><text x={x(r.now)} y={cy - 13} fontSize="9" textAnchor="middle" fill="var(--ink)">today</text></g>}
        </g>;
      })}
      <text x={LBL} y={H - 4} fontSize="10" fill="var(--muted)">day 1</text>
      {viz.window && <text x={LBL + ((viz.window[0] + viz.window[1] - 1) / 2) * cell} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--amber)">expected low</text>}
      <text x={W - R} y={H - 4} fontSize="10" textAnchor="end" fill="var(--muted)">day {viz.length}</text>
    </svg>
  );
}

/** Two bars per count: last cycle's low against this cycle's, with the change in plain percent. */
function ChangeViz({ items }: { items: Extract<Viz, { type: 'change' }>['items']; tone: PatternKind }) {
  const fmt = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v * 10) / 10));
  return (
    <div className="change-viz">
      {items.map(it => {
        const max = Math.max(it.from, it.to) || 1;
        const raw = ((it.to - it.from) / it.from) * 100;
        const pct = Math.abs(raw) < 10 ? Math.round(raw * 10) / 10 : Math.round(raw);
        return <div key={it.label + it.toLabel} className="change-item" role="img" aria-label={`${it.label}: ${it.fromLabel} low ${fmt(it.from)}, ${it.toLabel} low ${fmt(it.to)} ${it.unit}, ${pct}%`}>
          {items.length > 1 && <b>{it.label}</b>}
          <div className="bar-row"><span>{it.fromLabel}</span><span className="bar"><span style={{ width: `${(it.from / max) * 100}%`, background: '#C7C7CC' }} /></span><span className="val">{fmt(it.from)}</span></div>
          <div className="bar-row"><span>{it.toLabel}</span><span className="bar"><span style={{ width: `${(it.to / max) * 100}%`, background: pct < -25 ? 'var(--blue)' : 'var(--tint)' }} /></span><span className="val">{fmt(it.to)}</span></div>
          <span className="muted change-pct">{pct > 0 ? '+' : ''}{pct}% · {it.unit}</span>
        </div>;
      })}
    </div>
  );
}

function CycleChart({ plan, s }: { plan: TreatmentPlan; s: Series }) {
  const W = 340, H = 180, L = 40, R = 12, T = 12, B = 24;
  const days = plan.cycleLengthDays;
  const vals = s.points.map(p => p.value).concat(s.refLow != null ? [s.refLow] : []);
  const max = Math.max(...vals) * 1.1, min = 0;
  const x = (d: number) => L + ((d - 1) / (days - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  const cycles = [...new Set(s.points.map(p => p.cycle))];
  const fmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v * 10) / 10));
  const desc = cycles.map(c => `Cycle ${c}: ${s.points.filter(p => p.cycle === c).map(p => `day ${p.day} ${fmt(p.value)}`).join(', ')}`).join('. ');
  return (
    <figure style={{ margin: '12px 0 0' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${s.name} by day of cycle. ${desc}`} style={{ maxWidth: 560, display: 'block' }}>
        <rect x={x(plan.nadirStartDay)} y={T} width={x(plan.nadirEndDay) - x(plan.nadirStartDay)} height={H - T - B} rx="4" fill="var(--sand-soft)" />
        {s.refLow != null && <><line x1={L} x2={W - R} y1={y(s.refLow)} y2={y(s.refLow)} stroke="#34C759" strokeOpacity="0.6" strokeDasharray="4 3" /><text x={W - R} y={y(s.refLow) - 4} textAnchor="end" fontSize="9" fill="var(--ok)">lab's lower limit</text></>}
        {[0, 0.5, 1].map(f => <text key={f} x={L - 6} y={y(max * f) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{fmt(max * f)}</text>)}
        {[1, Math.round(days / 2), days].map((d, i) => <text key={d} x={x(d)} y={H - 6} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize="9" fill="var(--muted)">day {d}</text>)}
        {cycles.map((c, i) => {
          const pts = s.points.filter(p => p.cycle === c);
          const col = CYCLE_COLOURS[i % CYCLE_COLOURS.length];
          const last = i === cycles.length - 1;
          return <g key={c}>
            <polyline fill="none" stroke={col} strokeWidth={last ? 3 : 2.5} strokeLinejoin="round" points={pts.map(p => `${x(p.day)},${y(p.value)}`).join(' ')} />
            {pts.map((p, k) => <circle key={k} cx={x(p.day)} cy={y(p.value)} r={p.low ? 5 : 4} fill={p.low ? '#FF3B30' : col} stroke={p.low ? col : '#fff'} strokeWidth={p.low ? 2.5 : 1.5} />)}
          </g>;
        })}
      </svg>
      <figcaption className="row" style={{ gap: 14, fontSize: '0.8rem', flexWrap: 'wrap' }}>
        {cycles.map((c, i) => <span key={c} className="row" style={{ gap: 5 }}><span aria-hidden style={{ width: 14, height: 3, borderRadius: 2, background: CYCLE_COLOURS[i % CYCLE_COLOURS.length], display: 'inline-block' }} />Cycle {c}</span>)}
        <span className="row" style={{ gap: 5 }}><span aria-hidden style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--sand-soft)', display: 'inline-block' }} />Expected low days</span>
        <span className="muted">{s.unit}</span>
      </figcaption>
    </figure>
  );
}
