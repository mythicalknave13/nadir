import { useCallback, useEffect, useMemo, useState } from 'react';
import { cycleInfo, toISO, type TreatmentPlan } from './lib/calendar';
import { getPlan, getSettings, listCheckins, listReports, saveSettings, type CheckIn, type Settings, type StoredReport } from './lib/store';
import { loadRemoteConfig } from './lib/firebase';
import { nanoStatus, setCloudModel, setSecrets, type NanoStatus } from './lib/hybrid';
import { setForceOnDevice } from './lib/policy';
import { JUDGE, keepDataPermanently } from './lib/store';
import { seedJudge } from './lib/judge';
import { RULES_CONFIG } from './lib/rules';
import { Setup } from './views/Setup';
import { Today } from './views/Today';
import { Reports } from './views/Reports';
import { PlanView } from './views/PlanView';
import { Privacy } from './views/Privacy';
import { CaregiverView } from './views/CaregiverView';
import { AiBadge } from './views/common';

type Tab = 'today' | 'reports' | 'plan' | 'privacy';

export default function App() {
  const [ready, setReady] = useState(false);
  const [plan, setPlan] = useState<TreatmentPlan | undefined>();
  const [settings, setSettingsState] = useState<Settings>({ lang: 'en', role: 'patient' });
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [tab, setTab] = useState<Tab>('today');
  const [nano, setNano] = useState<NanoStatus>('unsupported');

  const reload = useCallback(async () => {
    if (JUDGE) await seedJudge().catch(() => {});
    const [p, s, r, c] = await Promise.all([getPlan(), getSettings(), listReports(), listCheckins()]);
    setSecrets([s.patientName]);
    if (p) keepDataPermanently().catch(() => {});
    setPlan(p); setSettingsState(s); setReports(r); setCheckins(c); setReady(true);
  }, []);

  useEffect(() => {
    reload();
    nanoStatus().then(setNano);
    const t = setInterval(() => nanoStatus().then(setNano), 15000);
    loadRemoteConfig().then(({ cloudModel, rulesOverrides, forceOnDevice }) => {
      setCloudModel(cloudModel);
      setForceOnDevice(forceOnDevice);
      Object.assign(RULES_CONFIG, Object.fromEntries(Object.entries(rulesOverrides).filter(([k, v]) => k in RULES_CONFIG && typeof v === 'number')));
    }).catch(() => {});
    return () => clearInterval(t);
  }, [reload]);

  const updateSettings = async (s: Settings) => { await saveSettings(s); setSettingsState(s); };
  const today = useMemo(() => new Date(), []);
  const ci = plan ? cycleInfo(plan, today) : null;

  if (!ready) return <div className="app"><p className="muted" style={{ padding: 40 }}>Loading…</p></div>;

  if (settings.role === 'caregiver' && settings.circleCode) {
    return <div className="app"><Header nano={nano} /><main><CaregiverView settings={settings} onLeave={() => updateSettings({ ...settings, role: 'patient', circleCode: undefined })} /></main></div>;
  }

  if (!plan) {
    return <div className="app"><Header nano={nano} /><main><Setup settings={settings} onSettings={updateSettings} onDone={reload} /></main></div>;
  }

  return (
    <div className="app">
      <Header nano={nano} />
      <main>
      {JUDGE && <JudgeBanner onReset={async () => { await seedJudge(true); location.reload(); }} />}
      {tab === 'today' && <Today plan={plan} ci={ci} reports={reports} checkins={checkins} settings={settings} onChange={reload} goReports={() => setTab('reports')} />}
      {tab === 'reports' && <Reports plan={plan} ci={ci} reports={reports} checkins={checkins} settings={settings} onChange={reload} />}
      {tab === 'plan' && <PlanView plan={plan} settings={settings} onSettings={updateSettings} onChange={reload} />}
      {tab === 'privacy' && <Privacy nano={nano} onWiped={reload} />}
      </main>
      <nav aria-label="Main sections" className="nav"><div className="nav-inner">
        {([['today', '☀︎', 'Today'], ['reports', '🧪', 'Reports'], ['plan', '🗓', 'Plan'], ['privacy', '🔒', 'Privacy']] as const).map(([id, icon, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><span aria-hidden>{icon}</span>{label}</button>
        ))}
      </div></nav>
      <p className="muted" style={{ textAlign: 'center', fontSize: '0.75rem', marginTop: 24 }}>
        Nadir supports, and never replaces, your oncology team. Data on this device as of {toISO(today)}.
      </p>
    </div>
  );
}

function Header({ nano }: { nano: NanoStatus }) {
  return (
    <header className="topbar">
      <div className="brand"><img src="/favicon.svg" alt="" /><div><h1 style={{ fontSize: '1.3rem' }}>Nadir</h1><small>Chemo care companion</small></div></div>
      <AiBadge nano={nano} />
    </header>
  );
}

function JudgeBanner({ onReset }: { onReset: () => void }) {
  return (
    <div className="card" style={{ borderLeft: '4px solid var(--tide)' }}>
      <b>Judge demo</b> · fictional patient, cycle 2 day 12 of a 21-day plan (the low-count window). A temperature of 38.4 °C has just been logged.
      <ol style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.9rem', lineHeight: 1.5 }}>
        <li><b>Today</b>: the fever rule fires "Call your team now". Rules decide this, not AI.</li>
        <li><b>Reports</b> → tap <b>Explain</b> on a low value. With Gemini Nano in Chrome it runs on this device; the answer is shown only if it agrees with the lab range.</li>
        <li><b>Privacy</b>: the ledger shows where every AI request ran and how many bytes left the device.</li>
        <li>Turn off Wi-Fi and repeat step 2. It still works.</li>
      </ol>
      <div className="row" style={{ marginTop: 8 }}><button className="btn small ghost" onClick={onReset}>Reset demo</button><span className="muted" style={{ fontSize: '0.8rem' }}>Uses a separate demo database; your own data is untouched.</span></div>
    </div>
  );
}
