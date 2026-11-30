import { useMemo, useState } from 'react';
import { upcomingLabs, toISO, type CycleInfo, type TreatmentPlan } from '../lib/calendar';
import { labWarnings, sortWarnings, symptomWarnings, testGaps, RULES_CONFIG, type SymptomEntry, type Warning } from '../lib/rules';
import { saveCheckin, getAcks, saveAcks, type CheckIn, type Settings, type StoredReport } from '../lib/store';
import { BY_ID, type Panel } from '../lib/dictionary';
import { PANEL_LABEL } from '../lib/drugs';
import { sendCircleAlert } from '../lib/circle';
import { RoutePill, WarningCard, UrgentCard, fmtDate } from './common';
import { findTemperature, matchWords, mergeFound, parseModel, SYMPTOM_SCHEMA, SYMPTOM_SYSTEM, type SymptomKey } from '../lib/describe';
import { redact } from '../lib/redact';
import { runHybrid, type RouteEntry } from '../lib/hybrid';
import { SYMPTOM_LABEL } from '../lib/symptoms';
import { SYMPTOMS } from '../lib/symptoms';
import { questionsFor, type SymptomDef } from '../lib/symptomSpec';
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
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [extras, setExtras] = useState<Record<string, boolean>>({});
  const [weight, setWeight] = useState('');
  const [stage, setStage] = useState<'idle' | 'checked' | 'signs'>('idle');
  const qs = useMemo(() => questionsFor(plan.drugs), [plan.drugs]);
  const [acks, setAcks] = useState<Record<string, string>>({});
  useEffect(() => { getAcks().then(setAcks); }, []);

  const recentFever = checkins.some(c => (c.tempC ?? 0) >= RULES_CONFIG.feverC && Date.now() - new Date(c.at).getTime() < 48 * 3600e3);
  const latestReport = reports.find(r => r.confirmed);
  const warnings: Warning[] = useMemo(() => sortWarnings([
    ...(latestCheck ? symptomWarnings(latestCheck, ci, plan.drugs) : ci?.inNadir ? symptomWarnings({}, ci) : []),
    ...(latestReport ? labWarnings(latestReport.rows, { recentFever, ci }) : []),
  ]), [latestCheck, latestReport, ci, recentFever, plan.drugs]);
  const gaps = testGaps(plan.drugs, panelsInCycle(reports, plan, ci)).filter(g => acks[`gap_${g.panel}`] !== `${ci?.cycle}`);
  const labs = upcomingLabs(plan, new Date(), 14);
  const overview = useMemo(() => howItsGoing(plan, reports, checkins), [plan, reports, checkins]);
  const overviewLine = overview.points.find(p => !p.text.startsWith('A fever was logged')) ?? overview.points[0];

  const submit = async () => {
    const t = temp ? Number(temp.replace(',', '.')) : undefined;
    const wkg = weight ? Number(weight.replace(',', '.')) : undefined;
    const answered = Object.fromEntries(Object.entries(ratings).filter(([, v]) => v !== undefined));
    const entry: CheckIn = { ...sym, ratings: answered, extras: Object.fromEntries(Object.entries(extras).filter(([, v]) => v)),
      weightKg: wkg && wkg > 20 && wkg < 250 ? wkg : undefined,
      tempC: t !== undefined && !Number.isNaN(t) ? (t > 50 ? (t - 32) * 5 / 9 : t) : undefined, date: todayISO, at: new Date().toISOString() };
    await saveCheckin(entry);
    const urgent = symptomWarnings(entry, ci, plan.drugs).filter(w => w.level === 'call_now');
    if (urgent.length && settings.circleCode) sendCircleAlert(settings.circleCode, 'call_now', urgent[0].title).catch(() => {});
    setTemp(''); setSym({}); setRatings({}); setExtras({}); setWeight(''); setStage('idle'); onChange();
    if (urgent.length) setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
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

      {warnings.some(w => w.level === 'call_now') && <div id="urgent" style={{ marginBottom: 6 }}>
        <UrgentCard items={warnings.filter(w => w.level === 'call_now')} />
      </div>}
      {warnings.length === 0 && latestCheck && <div className="card"><h3>Nothing worrying in today's check-in</h3><p className="muted">If anything changes, check in again. Always call your team if you feel unwell, whatever the app says.</p></div>}

      <div className="card checkin">
        <div className="spread"><h3>How are you feeling today?</h3>{latestCheck && <span className="muted">Last check-in {new Date(latestCheck.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}</div>
        <p className="muted" style={{ marginTop: 2 }}>{ci?.inNadir ? 'Low-immunity window: check in twice a day.' : 'Once a day is enough.'}</p>
        <Describe temp={temp} setTemp={setTemp} onFound={keys => { setSym(s => ({ ...s, ...Object.fromEntries(keys.map(k => [k, true])) })); setStage('checked'); }} />
        {stage === 'idle' && <button className="link-btn" onClick={() => setStage('signs')}>Prefer to tap? Show the warning signs</button>}
        {stage === 'checked' && <div className="chips" style={{ marginTop: 10 }}>
          {SYMPTOMS.filter(s => sym[s.key]).map(s => <button key={s.key} className="chip on" aria-pressed onClick={() => setSym({ ...sym, [s.key]: false })}>{s.label} ✕</button>)}
          <button className="chip add" onClick={() => setStage('signs')}>+ Add or change</button>
        </div>}
        {stage === 'signs' && <>
          <h3 className="q-section">Warning signs <span className="muted">tap any that apply</span></h3>
          <div className="chips">
            {SYMPTOMS.map(s => <button key={s.key} className={`chip ${sym[s.key] ? 'on' : ''}`} aria-pressed={!!sym[s.key]} onClick={() => setSym({ ...sym, [s.key]: !sym[s.key] })}>{s.label}</button>)}
          </div>
        </>}
        <details className="more-q">
          <summary>Daily questions <span className="muted">&nbsp;tiredness, sickness, mouth, bowels and more</span></summary>
          {qs.core.map(q => <Question key={q.id} q={q} value={ratings[q.id]} extras={extras} onValue={v => setRatings({ ...ratings, [q.id]: v })} onExtra={(id, v) => setExtras({ ...extras, [id]: v })} />)}
          {qs.drug.length > 0 && <>
            <h3 className="q-section">For your medicines <span className="muted">({plan.drugs.join(', ')})</span></h3>
            {qs.drug.map(q => <Question key={q.id} q={q} value={ratings[q.id]} extras={extras} onValue={v => setRatings({ ...ratings, [q.id]: v })} onExtra={(id, v) => setExtras({ ...extras, [id]: v })} />)}
          </>}
          <h3 className="q-section">More</h3>
          {qs.more.map(q => <Question key={q.id} q={q} value={ratings[q.id]} extras={extras} onValue={v => setRatings({ ...ratings, [q.id]: v })} onExtra={(id, v) => setExtras({ ...extras, [id]: v })} />)}
          <label className="q-row"><span className="q-text">Weight today (kg)</span>
            <input className="q-num" inputMode="decimal" placeholder="e.g. 62.5" value={weight} onChange={e => setWeight(e.target.value)} /></label>
        </details>
        {(stage !== 'idle' || temp || Object.keys(ratings).length > 0) && <button className="btn wide" style={{ marginTop: 14 }} onClick={submit}>{stage === 'checked' ? 'Save and see what to do' : 'Save check-in'}</button>}
      </div>

      {warnings.some(w => w.level !== 'call_now') && <div style={{ marginBottom: 6 }}>
        {warnings.filter(w => w.level === 'today' || w.level === 'watch').map(w => <WarningCard key={w.id} w={w} />)}
        <LaterList items={warnings.filter(w => w.level === 'next_visit' || w.level === 'info')} />
      </div>}
      {overview.enoughData && overviewLine && <button className={`card overview tone-${overview.tone}`} onClick={goPatterns} style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}>
        <span className="eyebrow">How it's going · from your own history</span>
        <div style={{ fontWeight: 600, marginTop: 4 }}>{overviewLine.text}</div>
        <span className="link-row">See your patterns</span>
      </button>}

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

/** One everyday question: a row of plain answers, the full wording of the chosen one, and any yes/no follow-ups. */
function Question({ q, value, extras, onValue, onExtra }: { q: SymptomDef; value?: number; extras: Record<string, boolean>; onValue: (v: number) => void; onExtra: (id: string, v: boolean) => void }) {
  const shown = (q.extras ?? []).filter(x => (value ?? 0) >= (x.showFrom ?? 1));
  return (
    <div className="q-row" role="group" aria-label={q.question}>
      <span className="q-text">{q.question}</span>
      <div className="segmented q-seg">
        {q.short.map((label, i) => <button key={i} className={value === i ? 'on' : ''} aria-pressed={value === i} title={q.options[i]} onClick={() => onValue(i)}>{label}</button>)}
      </div>
      {value !== undefined && value > 0 && <span className="q-desc">{q.options[value]}</span>}
      {shown.length > 0 && <div className="chips q-extras">{shown.map(x => <button key={x.id} className={`chip ${extras[x.id] ? 'on' : ''}`} aria-pressed={!!extras[x.id]} onClick={() => onExtra(x.id, !extras[x.id])}>{x.label}</button>)}</div>}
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

/** Say it in your own words: the AI (or fixed word matching) only ticks warning-sign chips for the person to check. */
function Describe({ onFound, temp, setTemp }: { onFound: (keys: SymptomKey[]) => void; temp: string; setTemp: (v: string) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<{ keys: SymptomKey[]; tempC?: number; question?: string; how: string; entry?: RouteEntry } | null>(null);
  const run = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const words = matchWords(text);
    const tempC = findTemperature(text);
    let ai: SymptomKey[] = [], question: string | undefined, entry: RouteEntry | undefined, how = 'Picked out on this device by fixed word matching (AI not available right now).';
    try {
      const r = redact(text);
      const res = await runHybrid('symptoms', r.text, { lang: 'en', json: true, schema: SYMPTOM_SCHEMA, system: SYMPTOM_SYSTEM, redactions: r.removed.reduce((n, x) => n + x.count, 0) });
      entry = res.entry;
      ({ symptoms: ai, question } = parseModel(res.text));
      how = 'Understood by AI, plus a fixed word check so clear warning words are never missed.';
    } catch { /* blocked or unavailable: the fixed word matching still runs */ }
    const keys = mergeFound(ai, words);
    if (tempC !== undefined && !temp) setTemp(String(tempC));
    onFound(keys);
    setFound({ keys, tempC, question, how, entry });
    setBusy(false);
  };
  return (
    <div className="describe">
      <textarea aria-label="Describe how you are feeling" rows={3} placeholder="In your own words, for example: shaky since the afternoon, mouth is sore, only ate a little rice" value={text} onChange={e => { setText(e.target.value); setFound(null); }} />
      <div className="describe-bar">
        <label className="temp-inline"><span>Temperature</span>
          <input inputMode="decimal" placeholder="37.0" value={temp} onChange={e => setTemp(e.target.value)} aria-label="Temperature" /><span className="muted">°C</span></label>
        <button className="btn" disabled={busy || !text.trim()} onClick={run}>{busy ? 'Reading…' : 'Check'}</button>
      </div>
      {found?.entry && <div style={{ marginTop: 8 }}><RoutePill entry={found.entry} /></div>}
      {found && <div className="describe-out" role="status">
        {found.keys.length || found.tempC !== undefined
          ? <p><b>We picked out:</b> {[...found.keys.map(k => SYMPTOM_LABEL[k]), ...(found.tempC !== undefined ? [`temperature ${found.tempC} °C`] : [])].join(', ')}.</p>
          : <p>No warning signs picked out. Tap any below that apply.</p>}
        <p className="muted">{found.how}</p>
        <p className="rules-note">Nadir's clinical rules decide what to do next, not the AI.</p>
      </div>}
    </div>
  );
}
