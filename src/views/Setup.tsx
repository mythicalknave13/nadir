import { useState } from 'react';
import { TEMPLATES, toISO, type TreatmentPlan } from '../lib/calendar';
import { DRUGS } from '../lib/drugs';
import { savePlan, type Settings } from '../lib/store';
import { PANEL_LABEL } from '../lib/drugs';

export function Setup({ settings, onSettings, onDone }: { settings: Settings; onSettings: (s: Settings) => void; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState('21day');
  const [start, setStart] = useState(toISO(new Date()));
  const [drugs, setDrugs] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [teamName, setTeamName] = useState(settings.teamName ?? '');
  const [teamPhone, setTeamPhone] = useState(settings.teamPhone ?? '');
  const tpl = TEMPLATES.find(t => t.id === templateId)!;

  const finish = async () => {
    const plan: TreatmentPlan = { ...tpl.plan, startDate: start, drugs, confirmedWithTeam: confirmed };
    await savePlan(plan);
    onDone();
  };

  if (step === 0) return (
    <div className="stack">
      <div className="card hero">
        <h2>Chemo is hard enough. Knowing what's normal shouldn't be.</h2>
        <p className="muted">Nadir reads your lab reports privately, keeps your treatment calendar, and tells you clearly when something needs a call to your care team.</p>
      </div>
      <div className="card">
        <h3>Who is using Nadir?</h3>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => { onSettings({ ...settings, role: 'patient' }); setStep(1); }}>I'm on treatment / I manage it</button>
        </div>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '18px 0' }} />
        <h3>I'm a family member with a care-circle code</h3>
        <p className="muted">You'll see alerts only (never lab values or reports).</p>
        <div className="row">
          <input aria-label="Care-circle code" placeholder="ABCDE-FGHJK" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase().trim())} style={{ padding: 10, borderRadius: 12, border: '1px solid var(--line)' }} />
          <button className="btn secondary" disabled={joinCode.length !== 11} onClick={() => onSettings({ ...settings, role: 'caregiver', circleCode: joinCode })}>Join</button>
        </div>
      </div>
    </div>
  );

  if (step === 1) return (
    <div className="card">
      <p className="muted">Step 1 of 3</p>
      <h2>Your treatment calendar</h2>
      <p className="muted">Use what your oncology team told you. You can change it any time.</p>
      <label className="field">How often is chemo given?
        <select value={templateId} onChange={e => setTemplateId(e.target.value)}>
          {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <label className="field">Day 1 of the first cycle
        <input type="date" value={start} onChange={e => setStart(e.target.value)} />
      </label>
      <div className="notice">
        Blood tests in this pattern: {tpl.plan.labSchedule.map(l => `${l.panels.map(p => PANEL_LABEL[p].split(' (')[0]).join(', ')}: ${l.label.toLowerCase()}`).join('; ')}.
        Low-immunity window: days {tpl.plan.nadirStartDay}–{tpl.plan.nadirEndDay}.
      </div>
      <label className="row" style={{ marginTop: 14 }}>
        <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
        <span>This matches what my care team told me (you can adjust it later in Plan)</span>
      </label>
      <div className="row" style={{ marginTop: 16 }}><button className="btn" onClick={() => setStep(2)}>Next</button></div>
    </div>
  );

  if (step === 2) return (
    <div className="card">
      <p className="muted">Step 2 of 3</p>
      <h2>Who should you call?</h2>
      <p className="muted">When a warning sign shows up, Nadir puts this number one tap away.</p>
        <label className="field">Hospital or cancer centre
          <input value={teamName} placeholder="Name of hospital or ward" onChange={e => setTeamName(e.target.value)} autoComplete="organization" />
        </label>
        <label className="field">24-hour number for chemo problems
          <input type="tel" inputMode="tel" value={teamPhone} placeholder="+91" onChange={e => setTeamPhone(e.target.value)} />
          <span className="muted" style={{ display: 'block', marginTop: 4, fontWeight: 400 }}>Usually on your chemotherapy alert card. Nadir shows it on every urgent warning. It stays on this device.</span>
        </label>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn" onClick={() => { onSettings({ ...settings, teamName: teamName.trim() || undefined, teamPhone: teamPhone.trim() || undefined }); setStep(3); }}>Next</button>
        <button className="btn ghost" onClick={() => setStep(3)}>Add later</button>
      </div>
    </div>
  );

  return (
    <div className="card">
      <p className="muted">Step 3 of 3</p>
      <h2>Your chemo medicines</h2>
      <p className="muted">Optional, but it lets Nadir remind you about tests your medicines need (for example liver or kidney tests). Check your treatment sheet.</p>
      <div className="chips" style={{ margin: '12px 0' }}>
        {DRUGS.map(d => {
          const name = d.names[0][0].toUpperCase() + d.names[0].slice(1);
          const on = drugs.includes(name);
          return <button key={d.id} className={`chip ${on ? 'on' : ''}`} onClick={() => setDrugs(on ? drugs.filter(x => x !== name) : [...drugs, name])}>{name}</button>;
        })}
      </div>
      <div className="row"><button className="btn" onClick={finish}>Start using Nadir</button><button className="btn ghost" onClick={finish}>Skip</button></div>
    </div>
  );
}
