import { useState } from 'react';
import { TEMPLATES, toICS, type TreatmentPlan } from '../lib/calendar';
import { DRUGS, findDrug, PANEL_LABEL } from '../lib/drugs';
import { savePlan, type Settings } from '../lib/store';
import { newCircleCode } from '../lib/circle';

export function PlanView({ plan, settings, onSettings, onChange }: { plan: TreatmentPlan; settings: Settings; onSettings: (s: Settings) => void; onChange: () => void }) {
  const [p, setP] = useState(plan);
  const [saved, setSaved] = useState(false);
  const save = async () => { await savePlan(p); setSaved(true); onChange(); setTimeout(() => setSaved(false), 1500); };
  const downloadIcs = () => {
    const url = URL.createObjectURL(new Blob([toICS(p)], { type: 'text/calendar' }));
    Object.assign(document.createElement('a'), { href: url, download: 'nadir-treatment.ics' }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="card">
        <h2>Treatment plan</h2>
        <p className="muted">Match this to what your oncology team told you.</p>
        <label className="field">Start from a common pattern
          <select onChange={e => { const t = TEMPLATES.find(x => x.id === e.target.value); if (t) setP({ ...p, ...t.plan }); }} defaultValue="">
            <option value="" disabled>Choose…</option>
            {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label className="field">Day 1 of cycle 1<input type="date" value={p.startDate} onChange={e => setP({ ...p, startDate: e.target.value })} /></label>
          <label className="field">Days per cycle<input type="number" min={7} max={42} value={p.cycleLengthDays} onChange={e => setP({ ...p, cycleLengthDays: +e.target.value })} /></label>
          <label className="field">Number of cycles<input type="number" min={1} max={30} value={p.cycles} onChange={e => setP({ ...p, cycles: +e.target.value })} /></label>
          <label className="field">Low-immunity window (days)
            <span className="row" style={{ marginTop: 6 }}>
              <input type="number" aria-label="Low-immunity window: first day" value={p.nadirStartDay} onChange={e => setP({ ...p, nadirStartDay: +e.target.value })} style={{ width: 70, padding: 10, borderRadius: 12, border: '1px solid var(--line)' }} /> to
              <input type="number" aria-label="Low-immunity window: last day" value={p.nadirEndDay} onChange={e => setP({ ...p, nadirEndDay: +e.target.value })} style={{ width: 70, padding: 10, borderRadius: 12, border: '1px solid var(--line)' }} />
            </span>
          </label>
        </div>
        <label className="field">Temperature your team told you to call at
          <select value={p.feverC ?? 37.5} onChange={e => setP({ ...p, feverC: +e.target.value })}>
            <option value={37.5}>37.5 °C (Macmillan and Cancer Research UK advice)</option>
            <option value={37.8}>37.8 °C</option>
            <option value={38}>38.0 °C</option>
          </select>
          <span className="muted" style={{ display: 'block', marginTop: 4, fontWeight: 400 }}>Use the number on your chemotherapy alert card. Below 36 °C is also a reason to call.</span>
        </label>
        <h3 style={{ marginTop: 6 }}>Blood tests your team asked for</h3>
        {p.labSchedule.map((l, i) => (
          <div key={i} className="row" style={{ margin: '8px 0' }}>
            <select aria-label={`Blood test ${i + 1}: when`} value={l.dayOffset} onChange={e => { const ls = [...p.labSchedule]; ls[i] = { ...l, dayOffset: +e.target.value, label: +e.target.value < 0 ? 'Before chemo' : `Day ${e.target.value} check` }; setP({ ...p, labSchedule: ls }); }} style={{ padding: 8, borderRadius: 10, border: '1px solid var(--line)' }}>
              <option value={-1}>Day before chemo</option>
              {Array.from({ length: p.cycleLengthDays }, (_, d) => <option key={d} value={d + 1}>Day {d + 1}</option>)}
            </select>
            {(['CBC', 'LFT', 'KFT', 'ELECTROLYTES'] as const).map(panel => (
              <button key={panel} className={`chip ${l.panels.includes(panel) ? 'on' : ''}`} onClick={() => { const ls = [...p.labSchedule]; ls[i] = { ...l, panels: l.panels.includes(panel) ? l.panels.filter(x => x !== panel) : [...l.panels, panel] }; setP({ ...p, labSchedule: ls }); }}>{panel === 'ELECTROLYTES' ? 'Salts' : panel}</button>
            ))}
            <button className="btn small ghost" onClick={() => setP({ ...p, labSchedule: p.labSchedule.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button className="btn small ghost" onClick={() => setP({ ...p, labSchedule: [...p.labSchedule, { panels: ['CBC'], dayOffset: 10, label: 'Day 10 check' }] })}>+ Add a blood test</button>

        <h3 style={{ marginTop: 16 }}>Chemo medicines</h3>
        <div className="chips" style={{ marginTop: 8 }}>
          {DRUGS.map(d => { const name = d.names[0][0].toUpperCase() + d.names[0].slice(1); const on = p.drugs.includes(name);
            return <button key={d.id} className={`chip ${on ? 'on' : ''}`} onClick={() => setP({ ...p, drugs: on ? p.drugs.filter(x => x !== name) : [...p.drugs, name] })}>{name}</button>; })}
        </div>
        {p.drugs.map(n => { const d = findDrug(n); return d && <p key={n} className="muted"><b>{n}:</b> {d.note} Tests usually recommended: {d.monitor.map(m => PANEL_LABEL[m].split(' (')[0]).join(', ')}.</p>; })}
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" onClick={save}>{saved ? 'Saved ✓' : 'Save plan'}</button>
          <button className="btn secondary" onClick={downloadIcs}>Add to my calendar (.ics)</button>
        </div>
      </div>

      <div className="card">
        <h2>Your oncology team</h2>
        <p className="muted">Who to call when Nadir says "call now".</p>
        <label className="field">Hospital or cancer centre
          <input value={settings.teamName ?? ''} placeholder="Name of hospital or ward" onChange={e => onSettings({ ...settings, teamName: e.target.value })} autoComplete="organization" />
        </label>
        <label className="field">24-hour number for chemo problems
          <input type="tel" inputMode="tel" value={settings.teamPhone ?? ''} placeholder="+91" onChange={e => onSettings({ ...settings, teamPhone: e.target.value })} />
          <span className="muted" style={{ display: 'block', marginTop: 4, fontWeight: 400 }}>Usually on your chemotherapy alert card. Nadir shows it on every urgent warning. It stays on this device.</span>
        </label>
      </div>

      <div className="card">
        <h2>Care circle</h2>
        <p className="muted">Let a family member get an alert when Nadir tells you to call your team. They see only the alert (for example "Temperature 38.4°C during chemo"), never your reports or values.</p>
        {settings.circleCode ? (
          <>
            <p>Share this code with them:</p>
            <p style={{ fontSize: '1.6rem', fontFamily: 'ui-monospace, monospace', letterSpacing: '0.1em', margin: '6px 0' }}>{settings.circleCode}</p>
            <p className="muted">They open Nadir, choose "I'm a family member", and enter the code.</p>
            <button className="btn small ghost" onClick={() => onSettings({ ...settings, circleCode: undefined })}>Stop sharing alerts</button>
          </>
        ) : <button className="btn" onClick={() => onSettings({ ...settings, circleCode: newCircleCode() })}>Create a care-circle code</button>}
      </div>

      <div className="card">
        <h2>Language for explanations</h2>
        <p className="muted">English explanations can run on this device. Malayalam and Hindi use the cloud model, with personal details removed first.</p>
        <div className="chips" style={{ marginTop: 8 }}>
          {([['en', 'English'], ['ml', 'മലയാളം'], ['hi', 'हिन्दी']] as const).map(([v, l]) => <button key={v} className={`chip ${settings.lang === v ? 'on' : ''}`} onClick={() => onSettings({ ...settings, lang: v })}>{l}</button>)}
        </div>
      </div>
    </div>
  );
}
