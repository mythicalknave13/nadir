import { useEffect, useState } from 'react';
import { LEVEL_LABEL, type Warning } from '../lib/rules';
import { onRouteLog, routeLog, warmUpDeviceModel, type NanoStatus, type RouteEntry } from '../lib/hybrid';
import { getPrefs, onPrefs, type PrivacyPrefs } from '../lib/policy';
import { getTeam, telHref } from '../lib/team';

export function AiBadge({ nano }: { nano: NanoStatus }) {
  const [p, setP] = useState<number | null>(null);
  if (nano === 'available') return <span className="pill device" title="AI runs privately on this device">● On-device AI ready</span>;
  if (nano === 'downloadable' || nano === 'downloading') {
    return (
      <button className="pill warn" style={{ border: 0 }} title="Download the on-device model so reports can be read privately"
        onClick={() => warmUpDeviceModel(v => setP(Math.round(v * 100))).catch(() => setP(null))}>
        {p === null ? '⬇ Set up private AI' : `Downloading ${p}%`}
      </button>
    );
  }
  return <span className="pill cloud" title="This device has no on-device model. Cloud AI is used only if you allow it, with personal details removed">☁ No on-device AI</span>;
}

export function RoutePill({ entry }: { entry?: RouteEntry }) {
  if (!entry) return null;
  if (entry.ranOn === 'pending') return <span className="pill pending">Thinking…</span>;
  if (entry.ranOn === 'on_device') return <span className="pill device" title={entry.reason}>● Ran on this device{entry.ms ? ` · ${(entry.ms / 1000).toFixed(1)}s` : ''}</span>;
  if (entry.ranOn === 'in_cloud') return <span className="pill cloud" title={entry.reason}>☁ Ran in cloud · {entry.bytesToCloud} bytes sent{entry.ms ? ` · ${(entry.ms / 1000).toFixed(1)}s` : ''}</span>;
  if (entry.ranOn === 'blocked') return <span className="pill warn" title={entry.reason}>Blocked · nothing sent</span>;
  return <span className="pill warn" title={entry.reason}>AI unavailable</span>;
}

export function useRouteLog(): RouteEntry[] {
  const [, force] = useState(0);
  useEffect(() => { const off = onRouteLog(() => force(x => x + 1)); return () => { off(); }; }, []);
  return routeLog();
}

export function WarningCard({ w, action }: { w: Warning; action?: React.ReactNode }) {
  return (
    <div className={`warning ${w.level}`} role={w.level === 'call_now' ? 'alert' : undefined}>
      <div className="level">{LEVEL_LABEL[w.level]}</div>
      <h3>{w.title}</h3>
      <p style={{ margin: 0 }}>{w.detail}</p>
      {w.watchFor && (
        <div className="watch-for">
          <div className="watch-head">Call the team straight away if you notice:</div>
          <ul>{w.watchFor.map(x => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <div className="source">Source: {w.source}</div>
      {(w.level === 'call_now' || w.level === 'today') && <CallTeam urgent={w.level === 'call_now'} />}
      {action}
    </div>
  );
}

/** All "call now" reasons in one card with a single call button, so an emergency reads as one clear instruction. */
export function UrgentCard({ items }: { items: Warning[] }) {
  if (items.length === 1) return <WarningCard w={items[0]} />;
  return (
    <div className="warning call_now" role="alert">
      <div className="level">{LEVEL_LABEL.call_now}</div>
      <h3>{items.length} warning signs together</h3>
      <ul className="urgent-list">
        {items.map(w => <li key={w.id}><b>{w.title}.</b> {w.detail}</li>)}
      </ul>
      <div className="source">Sources: {[...new Set(items.map(w => w.source))].join('; ')}</div>
      <CallTeam urgent />
    </div>
  );
}

/** Puts the team's 24-hour number one tap away on every urgent warning. */
export function CallTeam({ urgent }: { urgent: boolean }) {
  const t = getTeam();
  const href = telHref(t.phone);
  if (!href) return urgent ? <p className="muted call-missing">Add your oncology team's 24-hour number in Plan so it shows here.</p> : null;
  return <a className={`btn call-btn ${urgent ? 'urgent' : ''}`} href={href}>Call {t.name || 'your oncology team'} · {t.phone}</a>;
}

export const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export function usePrefs(): PrivacyPrefs {
  const [, force] = useState(0);
  useEffect(() => onPrefs(() => force(x => x + 1)), []);
  return getPrefs();
}
