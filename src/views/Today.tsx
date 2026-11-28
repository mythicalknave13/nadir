import { useMemo, useState } from 'react';
import { upcomingLabs, toISO, type CycleInfo, type TreatmentPlan } from '../lib/calendar';
import { labWarnings, sortWarnings, symptomWarnings, testGaps, RULES_CONFIG, type SymptomEntry, type Warning } from '../lib/rules';
import { saveCheckin, getAcks, saveAcks, type CheckIn, type Settings, type StoredReport } from '../lib/store';
import { BY_ID, type Panel } from '../lib/dictionary';
import { PANEL_LABEL } from '../lib/drugs';
import { sendCircleAlert } from '../lib/circle';
import { WarningCard, fmtDate } from './common';
import { SYMPTOMS } from '../lib/symptoms';
import { howItsGoing } from '../lib/patterns';
import { useEffect } from 'react';



export function panelsInCycle(reports: StoredReport[], plan: TreatmentPlan, ci: CycleInfo | null): Set<Panel> {
  const s = new Set<Panel>();
  if (!ci) return s;
  const windowStart = new Date(); windowStart.setDate(windowStart.getDate() - plan.cycleLengthDays);
  for (const r of reports) {
    if (new Date(r.collectedOn) < windowStart) continue;
    for (const row of r.rows) if (row.analyteId) s.add(BY_ID[row.analyteId].panel);
  }
  return s;
}

export function Today({ plan, ci, reports, checkins, settings, onChange, goReports, goPatterns }: {
  plan: TreatmentPlan; ci: CycleInfo | null; reports: StoredReport[]; checkins: CheckIn[]; settings: Settings; onChange: () => void; goReports: () => void; goPatterns: () => void;
}) {
  const todayISO = toISO(new Date());
  const todays = checkins.filter(c => c.date === todayISO);
  const latestCheck = todays[0];
  const [temp, setTemp] = useState<string>('');
  const [sym, setSym] = useState<SymptomEntry>({});
  const [acks, setAcks] = useState<Record<string, string>>({});
  useEffect(() => { getAcks().then(setAcks); }, []);

  const recentFever = checkins.some(c => (c.tempC ?? 0) >= RULES_CONFIG.feverC && Date.now() - new Date(c.at).getTime() < 48 * 3600e3);
  const latestReport = reports.find(r => r.confirmed);
  const warnings: Warning[] = useMemo(() => sortWarnings([
    ...(latestCheck ? symptomWarnings(latestCheck, ci) : ci?.inNadir ? symptomWarnings({}, ci) : []),
    ...(latestReport ? labWarnings(latestReport.rows, { recentFever, ci }) : []),
  ]), [latestCheck, latestReport, ci, recentFever]);
  const gaps = testGaps(plan.drugs, panelsInCycle(reports, plan, ci)).filter(g => acks[`gap_${g.panel}`] !== `${ci?.cycle}`);
  const labs = upcomingLabs(plan, new Date(), 14);
  const overview = useMemo(() => howItsGoing(plan, reports, checkins), [plan, reports, checkins]);
  const overviewLine = overview.points.find(p => !p.text.startsWith('A fever was logged')) ?? overview.points[0];

  const submit = async () => {
    const t = temp ? Number(temp.replace(',', '.')) : undefined;
    const entry: CheckIn = { ...sym, tempC: t !== undefined && !Number.isNaN(t) ? (t > 50 ? (t - 32) * 5 / 9 : t) : undefined, date: todayISO, at: new Date().toISOString() };
    await saveCheckin(entry);
    const urgent = symptomWarnings(entry, ci).filter(w => w.level === 'call_now');
    if (urgent.length && settings.circleCode) sendCircleAlert(settings.circleCode, 'call_now', urgent[0].title).catch(() => {});
    setTemp(''); setSym({}); onChange();
  };

  return (
    <div>
      {ci && (
        <div className="card hero">
          {ci.cycle === 0 ? <><h2>Treatment starts {fmtDate(ci.nextChemo!)}</h2><p className="muted">In {ci.daysToNextChemo} days</p></>
            : ci.cycle > plan.cycles ? <><h2>Treatment course complete</h2><p className="muted">Keep reporting symptoms to your team for the next few weeks.</p></>
            : <>
              <div className="spread muted hero-meta"><span>Cycle {ci.cycle} of {plan.cycles}</span><span>{ci.nextChemo ? `Next chemo in ${ci.daysToNextChemo} days` : 'Last cycle'}</span></div>
              <h2 className="hero-day">Day {ci.day}{ci.inNadir && <span>Low-immunity window</span>}</h2>
              <div className="timeline" style={{ gridTemplateColumns: `repeat(${plan.cycleLengthDays}, 1fr)` }} role="img" aria-label={`Cycle timeline: day ${ci.day} of ${plan.cycleLengthDays}${ci.inNadir ? ', in the low-count window' : ''}`}>
                {Array.from({ length: plan.cycleLengthDays }, (_, i) => <div key={i} className={`${i + 1 >= plan.nadirStartDay && i + 1 <= plan.nadirEndDay ? 'nadir' : i + 1 < ci.day ? 'past' : ''} ${i + 1 === ci.day ? 'today' : ''}`} />)}
              </div>
            </>}
        </div>
      )}

      {warnings.length > 0 && <div style={{ marginBottom: 6 }}>
        {warnings.filter(w => w.level === 'call_now' || w.level === 'today').map(w => <WarningCard key={w.id} w={w} />)}
        <LaterList items={warnings.filter(w => w.level === 'next_visit' || w.level === 'info')} />
      </div>}
      {overview.enoughData && overviewLine && <button className={`card overview tone-${overview.tone}`} onClick={goPatterns} style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}>
        <span className="eyebrow">How it's going · from your own history</span>
        <div style={{ fontWeight: 600, marginTop: 4 }}>{overviewLine.text}</div>
        <span className="link-row">See your patterns</span>
      </button>}
      {warnings.length === 0 && latestCheck && <div className="card"><h3>Nothing worrying in today's check-in</h3><p className="muted">If anything changes, check in again. Always call your team if you feel unwell, whatever the app says.</p></div>}

      <div className="card">
        <div className="spread"><h3>Daily check-in</h3>{latestCheck && <span className="muted">Last: {new Date(latestCheck.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}</div>
        <p className="muted">Takes 30 seconds. {ci?.inNadir ? 'Twice a day during the low-immunity window.' : 'Once a day is enough.'}</p>
        <div className="temp" style={{ margin: '12px 0' }}>
          <input inputMode="decimal" placeholder="37.0" value={temp} onChange={e => setTemp(e.target.value)} aria-label="Temperature" />
          <span className="muted">°C (or °F)</span>
        </div>
        <p className="muted" style={{ marginBottom: 8 }}>Anything new? Tap all that apply.</p>
        <div className="chips">
          {SYMPTOMS.map(s => <button key={s.key} className={`chip ${sym[s.key] ? 'on' : ''}`} onClick={() => setSym({ ...sym, [s.key]: !sym[s.key] })}>{s.label}</button>)}
        </div>
        <div className="row" style={{ marginTop: 14 }}><button className="btn" onClick={submit}>Save check-in</button></div>
      </div>

      {gaps.map(g => (
        <div className="card" key={g.panel}>
          <div className="eyebrow">Recommended test</div>
          <h3 style={{ margin: '4px 0' }}>{PANEL_LABEL[g.panel]}</h3>
          <p>{g.detail}</p>
          <div className="source">Source: FDA prescribing information (DailyMed) for {g.drugs.join(', ')}</div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn small" onClick={goReports}>Upload a report</button>
            <button className="btn small ghost" onClick={async () => { const a = { ...acks, [`gap_${g.panel}`]: `${ci?.cycle}` }; await saveAcks(a); setAcks(a); }}>Remind me next cycle</button>
          </div>
        </div>
      ))}

      <div className="card">
        <h3>Blood tests coming up</h3>
        {labs.length === 0 ? <p className="muted">None in the next 2 weeks.</p> : (
          <ul style={{ paddingLeft: 18, margin: '8px 0 0' }}>
            {labs.map((l, i) => <li key={i} style={{ marginBottom: 6 }}><b>{fmtDate(l.date)}</b>: {l.panels.map(p => PANEL_LABEL[p].split(' (')[0]).join(', ')} <span className="muted">({l.label.toLowerCase()}, cycle {l.cycle})</span></li>)}
          </ul>
        )}
        {latestReport ? <p className="muted">Latest report: {latestReport.collectedOn}</p> : <button className="btn small secondary" style={{ marginTop: 8 }} onClick={goReports}>Add your first lab report</button>}
      </div>
    </div>
  );
}

/** Calmer grouping: everything that can wait for the next visit sits in one card, closed by default. */
function LaterList({ items }: { items: Warning[] }) {
  if (!items.length) return null;
  return (
    <details className="card" style={{ padding: '14px 18px' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, minHeight: 44, display: 'flex', alignItems: 'center' }}>
        {items.length} thing{items.length === 1 ? '' : 's'} to mention at your next visit
      </summary>
      <div style={{ marginTop: 8 }}>{items.map(w => <WarningCard key={w.id} w={w} />)}</div>
    </details>
  );
}
