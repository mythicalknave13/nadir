import { useEffect, useRef, useState } from 'react';
import { dumpAll, keepDataPermanently, restoreAll, wipeAll, JUDGE } from '../lib/store';
import { lockBackup, unlockBackup, type BackupFile } from '../lib/backup';
import { bytesSentThisSession, type NanoStatus } from '../lib/hybrid';
import { isForcedOnDevice, setPrefs } from '../lib/policy';
import { AiBadge, useRouteLog, usePrefs } from './common';

const TASK_LABEL = { extract: 'Read report lines', explain: 'Explain a result', summary: 'Cycle summary', symptoms: 'Symptom notes', scan: 'Read scanned report', learn: 'What is this test?' } as const;

export function Privacy({ nano, onWiped }: { nano: NanoStatus; onWiped: () => void }) {
  const log = useRouteLog();
  const prefs = usePrefs();
  const sent = bytesSentThisSession();
  const onDevice = log.filter(e => e.ranOn === 'on_device').length;
  const blocked = log.filter(e => e.ranOn === 'blocked').length;
  const avg = (side: 'on_device' | 'in_cloud') => { const t = log.filter(e => e.ranOn === side && e.ms).map(e => e.ms!); return t.length ? `${(t.reduce((a, b) => a + b, 0) / t.length / 1000).toFixed(1)}s` : '–'; };
  return (
    <div>
      <div className="card">
        <div className="spread"><h2>Where your data goes</h2><AiBadge nano={nano} /></div>
        <div className="ledger-total" style={{ margin: '12px 0', padding: 14, borderRadius: 14, background: sent ? 'var(--warn-bg, #fff6e5)' : 'var(--ok-bg, #e8f6ef)' }}>
          <b style={{ fontSize: '1.4rem' }}>{sent} bytes</b> of your health data left this device this session.
          <div className="muted" style={{ fontSize: '0.8rem' }}>{onDevice} AI request{onDevice === 1 ? '' : 's'} ran on this device · {blocked} blocked before sending</div>
          <div className="muted" style={{ fontSize: '0.8rem' }}>Average time: on this device {avg('on_device')} · in the cloud {avg('in_cloud')}</div>
        </div>
        <table className="values" style={{ marginTop: 4 }}>
          <thead><tr><th>Data</th><th>Where AI may process it</th></tr></thead>
          <tbody>
            <tr><td>Name, phone, patient ID, address</td><td>Nowhere. Removed by fixed rules before any AI step, then a leak gate re-checks every outgoing request.</td></tr>
            <tr><td>Your report lines, results, symptoms</td><td>This device only (Gemini Nano, <code>ONLY_ON_DEVICE</code>). Cloud only if you allow it below, de-identified.</td></tr>
            <tr><td>"What is this test?"</td><td>Cloud (<code>ONLY_IN_CLOUD</code>). Only the test name is sent, never your value.</td></tr>
            <tr><td>Warnings and alerts</td><td>No AI. Fixed clinical rules decide them.</td></tr>
            <tr><td>Care-circle alerts</td><td>Only the alert level and a short title reach your family member.</td></tr>
          </tbody>
        </table>
        <div className="group" style={{ marginTop: 14 }}>
          <label className="toggle-row"><span>Allow cloud AI for my results<small>Only when this device can't run AI. Personal details removed first.</small></span><input type="checkbox" role="switch" className="switch" checked={prefs.cloudConsent} disabled={prefs.neverCloud || isForcedOnDevice()} onChange={e => setPrefs({ cloudConsent: e.target.checked })} /></label>
          <label className="toggle-row"><span>Never use cloud AI<small>Everything stays on this device, always.</small></span><input type="checkbox" role="switch" className="switch" checked={prefs.neverCloud} onChange={e => setPrefs({ neverCloud: e.target.checked })} /></label>
          {isForcedOnDevice() && <p className="notice">Cloud AI is switched off for everyone right now.</p>}
        </div>
      </div>
      <div className="card">
        <h2>Privacy ledger</h2>
        <p className="muted">Every AI request this session: where it ran, why, and exactly what left the device.</p>
        {log.length === 0 ? <p className="muted">No AI requests yet. Read a report or ask for an explanation.</p> : (
          <table className="values log" style={{ marginTop: 8 }}>
            <thead><tr><th>Time</th><th>Task</th><th>Ran on</th><th>Why</th></tr></thead>
            <tbody>{log.map(e => (
              <tr key={e.id}>
                <td>{e.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                <td>{TASK_LABEL[e.task]}<div className="muted" style={{ fontSize: '0.75rem' }}>{e.inputChars} chars{e.redactions ? ` · ${e.redactions} details removed` : ''}</div></td>
                <td>{e.ranOn === 'on_device' ? <span className="pill device">Device</span> : e.ranOn === 'in_cloud' ? <span className="pill cloud">Cloud</span> : e.ranOn === 'pending' ? <span className="pill pending">…</span> : e.ranOn === 'blocked' ? <span className="pill warn">Blocked</span> : <span className="pill warn">Error</span>}
                  <div className="muted" style={{ fontSize: '0.75rem' }}>{e.bytesToCloud} bytes sent{e.ms ? ` · ${(e.ms / 1000).toFixed(1)}s` : ''}</div></td>
                <td style={{ fontSize: '0.8rem' }}>{e.reason}<div className="muted" style={{ fontSize: '0.72rem' }}>mode: {e.mode} · on-device model: {e.nano}</div>
                  {e.sentToCloud && <details><summary style={{ fontSize: '0.75rem' }}>Exactly what the cloud received</summary><pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.72rem' }}>{e.sentToCloud}</pre></details>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <BackupCard onRestored={onWiped} />
      <div className="card">
        <h2>Delete everything</h2>
        <p className="muted">Removes your plan, reports and check-ins from this device.</p>
        <button className="btn ghost" onClick={async () => { if (window.confirm('Delete all Nadir data on this device?')) { await wipeAll(); onWiped(); } }}>Delete all my data</button>
      </div>
    </div>
  );
}

function BackupCard({ onRestored }: { onRestored: () => void }) {
  const [kept, setKept] = useState<boolean | null>(null);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [file, setFile] = useState<BackupFile | null>(null);
  const [rpw, setRpw] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { keepDataPermanently().then(setKept); }, []);

  const save = async () => {
    try {
      const f = await lockBackup(await dumpAll(), pw);
      const url = URL.createObjectURL(new Blob([JSON.stringify(f)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `nadir-backup-${f.created.slice(0, 10)}${JUDGE ? '-demo' : ''}.nadir`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setPw(''); setMsg('Backup saved. Keep the file and the password safe; without the password nobody can open it, including us.');
    } catch (e) { setMsg((e as Error).message); }
  };
  const restore = async () => {
    if (!file) return;
    try {
      const dump = await unlockBackup(file, rpw);
      if (!window.confirm(`Replace the data on this device with this backup (${dump.reports?.length ?? 0} reports, ${dump.checkins?.length ?? 0} check-ins)?`)) return;
      await restoreAll(dump); setFile(null); setRpw(''); setMsg('Backup restored.'); onRestored();
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <div className="card">
      <h2>Keep your history safe</h2>
      <p className="muted">Your history lives only on this device. {kept === true ? 'The browser has agreed to keep it permanently.' : kept === false ? 'This browser may clear it if space runs low, so keep a backup.' : 'Keep a backup in case this browser is cleared.'}</p>
      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <input type="password" aria-label="Backup password" placeholder="Backup password (8+ characters)" value={pw} onChange={e => setPw(e.target.value)} style={{ padding: 10, borderRadius: 12, border: '1px solid var(--line)', minWidth: 220 }} />
        <button className="btn secondary" disabled={pw.length < 8} onClick={save}>Save a locked backup</button>
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <button className="btn ghost" onClick={() => fileRef.current?.click()}>Restore from a backup…</button>
        <input ref={fileRef} type="file" accept=".nadir,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) { try { setFile(JSON.parse(await f.text())); setMsg(null); } catch { setMsg('That file could not be read.'); } } e.target.value = ''; }} />
        {file && <><input type="password" aria-label="Password for this backup" placeholder="Password for this backup" value={rpw} onChange={e => setRpw(e.target.value)} style={{ padding: 10, borderRadius: 12, border: '1px solid var(--line)' }} /><button className="btn" onClick={restore}>Unlock and restore</button></>}
      </div>
      {msg && <p className="notice" style={{ marginTop: 10 }} role="status">{msg}</p>}
      <p className="muted" style={{ fontSize: '0.78rem', marginTop: 8 }}>The backup is locked on this device (AES-256) before it is saved. It is never uploaded.</p>
    </div>
  );
}
