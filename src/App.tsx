import { useCallback, useEffect, useMemo, useState } from 'react';
import { cycleInfo, toISO, type TreatmentPlan } from './lib/calendar';
import { getPlan, getSettings, listCheckins, listReports, saveSettings, type CheckIn, type Settings, type StoredReport } from './lib/store';
import { loadRemoteConfig } from './lib/firebase';
import { nanoStatus, setCloudModel, setSecrets, type NanoStatus } from './lib/hybrid';
import { setForceOnDevice } from './lib/policy';
import { JUDGE, keepDataPermanently } from './lib/store';
import { seedJudge } from './lib/judge';
import { setTeam } from './lib/team';
import { RULES_CONFIG, setTeamFever } from './lib/rules';
import { Setup } from './views/Setup';
import { Today } from './views/Today';
import { Reports } from './views/Reports';
import { PlanView } from './views/PlanView';
import { Privacy } from './views/Privacy';
import { CaregiverView } from './views/CaregiverView';
import { AiBadge } from './views/common';
import { Welcome } from './views/Welcome';
import { Patterns } from './views/Patterns';

const TAB_ICON: Record<string, string> = {
  today: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8',
  reports: 'M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5',
  patterns: 'M3 7 C 8 7, 9 18, 12 18 S 16 7, 21 7',
  plan: 'M4 5h16v15H4z M4 10h16 M9 3v4 M15 3v4',
  privacy: 'M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z',
};
const TAB_TITLE: Record<string, string> = { today: 'Today', reports: 'Reports', patterns: 'Patterns', plan: 'Plan', privacy: 'Privacy' };
const seenWelcome = () => { try { return localStorage.getItem('nadir-welcomed') === '1'; } catch { return true; } };

type Tab = 'today' | 'reports' | 'patterns' | 'plan' | 'privacy';

export default function App() {
  const [ready, setReady] = useState(false);
  const [plan, setPlan] = useState<TreatmentPlan | undefined>();
  const [settings, setSettingsState] = useState<Settings>({ lang: 'en', role: 'patient' });
  const [reports, setReports] = useState<StoredReport[]>([]);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [tab, setTab] = useState<Tab>('today');
  const [nano, setNano] = useState<NanoStatus>('unsupported');
  const [welcomed, setWelcomed] = useState(seenWelcome);

  const reload = useCallback(async () => {
    if (JUDGE) await seedJudge().catch(() => {});
    const [p, s, r, c] = await Promise.all([getPlan(), getSettings(), listReports(), listCheckins()]);
    setSecrets([s.patientName]);
    setTeam(s.teamName, s.teamPhone);
    if (p) keepDataPermanently().catch(() => {});
    setTeamFever(p?.feverC);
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

  const updateSettings = async (s: Settings) => { setTeam(s.teamName, s.teamPhone); await saveSettings(s); setSettingsState(s); };
  const today = useMemo(() => new Date(), []);
  const ci = plan ? cycleInfo(plan, today) : null;

  if (!ready) return <div className="app"><p className="muted" style={{ padding: 40 }}>Loading…</p></div>;

  if (settings.role === 'caregiver' && settings.circleCode) {
    return <div className="app"><Header nano={nano} title="Family" /><main><CaregiverView settings={settings} onLeave={() => updateSettings({ ...settings, role: 'patient', circleCode: undefined })} /></main></div>;
  }

  if (!plan && !welcomed && !JUDGE) {
    return <div className="app"><main><Welcome lang={settings.lang} onLang={l => updateSettings({ ...settings, lang: l })} onContinue={() => { try { localStorage.setItem('nadir-welcomed', '1'); } catch { /* private mode */ } setWelcomed(true); }} /></main></div>;
  }

  if (!plan) {
    return <div className="app"><Header nano={nano} title="Set up" /><main><Setup settings={settings} onSettings={updateSettings} onDone={reload} /></main></div>;
  }

  return (
    <div className="app">
      <Header nano={nano} title={TAB_TITLE[tab]} />
      <main>
      {JUDGE && tab === 'today' && <JudgeBanner onReset={async () => { await seedJudge(true); location.reload(); }} />}
      {tab === 'today' && <Today plan={plan} ci={ci} reports={reports} checkins={checkins} settings={settings} onChange={reload} goReports={() => setTab('reports')} goPatterns={() => { setTab('patterns'); window.scrollTo(0, 0); }} />}
      {tab === 'reports' && <Reports plan={plan} ci={ci} reports={reports} checkins={checkins} settings={settings} onChange={reload} />}
      {tab === 'patterns' && <Patterns plan={plan} reports={reports} checkins={checkins} goReports={() => setTab('reports')} />}
      {tab === 'plan' && <PlanView plan={plan} settings={settings} onSettings={updateSettings} onChange={reload} />}
      {tab === 'privacy' && <Privacy nano={nano} onWiped={reload} />}
      </main>
      <nav aria-label="Main sections" className="nav"><div className="nav-inner">
        {(['today', 'reports', 'patterns', 'plan', 'privacy'] as const).map(id => (
          <button key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); window.scrollTo(0, 0); }}><svg aria-hidden width="26" height="26" viewBox="0 0 24 24"><path d={TAB_ICON[id]} /></svg>{TAB_TITLE[id]}</button>
        ))}
      </div></nav>
      <p className="muted footnote">
        Nadir supports, and never replaces, your oncology team. Data on this device as of {toISO(today)}.
      </p>
    </div>
  );
}

function Header({ nano, title }: { nano: NanoStatus; title: string }) {
  return (
    <header className="topbar">
      <div className="brand"><small><img src="/favicon.svg" alt="" />Nadir</small><h1>{title}</h1></div>
      <AiBadge nano={nano} />
    </header>
  );
}

function JudgeBanner({ onReset }: { onReset: () => void }) {
  return (
    <details className="card" open style={{ boxShadow: 'inset 0 0 0 1.5px var(--tint-soft)' }}>
      <summary style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, minHeight: 32 }}><span className="eyebrow" style={{ color: 'var(--tint)', whiteSpace: 'nowrap' }}>Judge demo</span><span className="muted">Fictional patient, cycle 2 day 12</span></summary>
      <p style={{ fontSize: '0.92rem', margin: '8px 0 0' }}>The low-count window of a 21-day plan. Today's check-in has not been done yet.</p>
      <ol style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.9rem', lineHeight: 1.5 }}>
        <li><b>Today</b>: type <i>shivering since evening, temp 38.4</i> and tap <b>Check</b>. On-device AI picks out the signs; tap <b>Save and see what to do</b> and the fever rules fire "Call your team now". Rules decide this, not AI.</li>
        <li><b>Reports</b> → tap <b>Explain</b> on a low value. With Gemini Nano in Chrome it runs on this device; the answer is shown only if it agrees with the lab range.</li>
        <li><b>Privacy</b>: the ledger shows where every AI request ran and how many bytes left the device.</li>
        <li>Turn off Wi-Fi and repeat step 2. It still works.</li>
      </ol>
      <div className="row" style={{ marginTop: 8 }}><button className="btn small ghost" onClick={onReset}>Reset demo</button><span className="muted" style={{ fontSize: '0.8rem' }}>Uses a separate demo database; your own data is untouched.</span></div>
    </details>
  );
}
