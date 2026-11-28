import { useMemo, useState } from 'react';
import type { TreatmentPlan } from '../lib/calendar';
import type { CheckIn, StoredReport } from '../lib/store';
import { findPatterns, historySummary, seriesByCycle, type Series } from '../lib/patterns';

const CYCLE_COLOURS = ['var(--sand)', 'var(--tide-2)', 'var(--amber)', 'var(--blue)', 'var(--tide)', 'var(--red)'];

/** Your patterns: every cycle drawn on top of each other by cycle day, worked out on this device. */
export function Patterns({ plan, reports, checkins }: { plan: TreatmentPlan; reports: StoredReport[]; checkins: CheckIn[] }) {
  const series = useMemo(() => seriesByCycle(plan, reports), [plan, reports]);
  const patterns = useMemo(() => findPatterns(plan, reports, checkins), [plan, reports, checkins]);
  const hist = historySummary(plan, reports, checkins);
  const [pick, setPick] = useState<string>('anc');
  const s = series.find(x => x.id === pick) ?? series[0];
  if (!series.length && !patterns.length) return null;
  return (
    <div className="card">
      <div className="spread"><h2>Your patterns</h2><span className="pill device" title="Worked out with plain arithmetic on this device. No AI, nothing sent.">● On this device · no AI</span></div>
      <p className="muted">From {hist.reports} report{hist.reports === 1 ? '' : 's'} and {hist.checkins} check-in{hist.checkins === 1 ? '' : 's'} across {hist.cycles} cycle{hist.cycles === 1 ? '' : 's'}. Your history never leaves this device.</p>
      {series.length > 0 && <>
        <div className="chips" role="group" aria-label="Choose a blood count" style={{ margin: '10px 0' }}>
          {series.map(x => <button key={x.id} className={`chip ${x.id === s.id ? 'on' : ''}`} aria-pressed={x.id === s.id} onClick={() => setPick(x.id)}>{x.name}</button>)}
        </div>
        <CycleChart plan={plan} s={s} />
      </>}
      {patterns.length === 0
        ? <p className="muted" style={{ marginTop: 10 }}>Patterns appear once you have readings from two cycles. Keep adding reports and daily check-ins.</p>
        : <div className="stack" style={{ marginTop: 12 }}>{patterns.map(p => (
          <div key={p.id} className="pattern" style={{ borderLeft: '4px solid var(--tide-2)', padding: '8px 12px', background: 'var(--paper)', borderRadius: 12 }}>
            <b>{p.title}</b>
            <p style={{ margin: '4px 0' }}>{p.detail}</p>
            <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem' }}>{p.evidence.map((e, i) => <li key={i}>{e}</li>)}</ul>
          </div>))}</div>}
      <p className="muted" style={{ fontSize: '0.78rem', marginTop: 10 }}>Patterns are for talking with your care team. They never decide warnings.</p>
    </div>
  );
}

function CycleChart({ plan, s }: { plan: TreatmentPlan; s: Series }) {
  const W = 340, H = 170, L = 44, R = 16, T = 10, B = 26;
  const days = plan.cycleLengthDays;
  const vals = s.points.map(p => p.value).concat(s.refLow != null ? [s.refLow] : []);
  const max = Math.max(...vals) * 1.1, min = 0;
  const x = (d: number) => L + ((d - 1) / (days - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min || 1)) * (H - T - B);
  const cycles = [...new Set(s.points.map(p => p.cycle))];
  const fmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v * 10) / 10));
  const desc = cycles.map(c => `Cycle ${c}: ${s.points.filter(p => p.cycle === c).map(p => `day ${p.day} ${fmt(p.value)}`).join(', ')}`).join('. ');
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${s.name} by day of cycle. ${desc}`}>
        <rect x={x(plan.nadirStartDay)} y={T} width={x(plan.nadirEndDay) - x(plan.nadirStartDay)} height={H - T - B} fill="var(--amber-bg)" />
        <text x={(x(plan.nadirStartDay) + x(plan.nadirEndDay)) / 2} y={T + 12} textAnchor="middle" fontSize="9" fill="var(--amber)">expected low window</text>
        {s.refLow != null && <><line x1={L} x2={W - R} y1={y(s.refLow)} y2={y(s.refLow)} stroke="var(--muted)" strokeDasharray="4 3" /><text x={W - R} y={y(s.refLow) - 3} textAnchor="end" fontSize="9" fill="var(--muted)">lab's lower limit</text></>}
        {[0, 0.5, 1].map(f => <text key={f} x={L - 6} y={y(max * f) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{fmt(max * f)}</text>)}
        {[1, Math.round(days / 2), days].map((d, i) => <text key={d} x={x(d)} y={H - 8} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} fontSize="9" fill="var(--muted)">day {d}</text>)}
        {cycles.map((c, i) => {
          const pts = s.points.filter(p => p.cycle === c);
          const col = CYCLE_COLOURS[i % CYCLE_COLOURS.length];
          return <g key={c}>
            <polyline fill="none" stroke={col} strokeWidth="2.5" points={pts.map(p => `${x(p.day)},${y(p.value)}`).join(' ')} />
            {pts.map((p, k) => <circle key={k} cx={x(p.day)} cy={y(p.value)} r="4" fill={col} stroke="#fff" strokeWidth="1.5" />)}
          </g>;
        })}
      </svg>
      <figcaption className="row" style={{ gap: 12, fontSize: '0.8rem', flexWrap: 'wrap' }}>
        {cycles.map((c, i) => <span key={c} className="row" style={{ gap: 4 }}><span aria-hidden style={{ width: 14, height: 4, borderRadius: 2, background: CYCLE_COLOURS[i % CYCLE_COLOURS.length], display: 'inline-block' }} />Cycle {c}</span>)}
        <span className="muted">{s.unit}</span>
      </figcaption>
    </figure>
  );
}
