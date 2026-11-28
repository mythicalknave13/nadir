import { useEffect, useRef, useState } from 'react';
import { watchCircle, type CircleAlert } from '../lib/circle';
import { LEVEL_LABEL } from '../lib/rules';
import type { Settings } from '../lib/store';

export function CaregiverView({ settings, onLeave }: { settings: Settings; onLeave: () => void }) {
  const [alerts, setAlerts] = useState<CircleAlert[]>([]);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => watchCircle(settings.circleCode!, a => {
    if (seen.current) {
      const fresh = a.filter(x => !seen.current!.has(x.id) && (x.level === 'call_now' || x.level === 'today'));
      if (fresh.length && 'Notification' in window && Notification.permission === 'granted') new Notification('Nadir', { body: `${LEVEL_LABEL[fresh[0].level]}: ${fresh[0].title}` });
    }
    seen.current = new Set(a.map(x => x.id));
    setAlerts(a);
  }), [settings.circleCode]);

  return (
    <div>
      <div className="card hero">
        <h2>Care circle {settings.circleCode}</h2>
        <p className="muted">You'll see an alert here when Nadir tells them to contact their care team. You won't see reports or values; ask them directly if you're worried.</p>
        {'Notification' in window && Notification.permission !== 'granted' && <button className="btn secondary" style={{ color: '#fff', borderColor: '#fff', marginTop: 8 }} onClick={() => Notification.requestPermission()}>Turn on notifications</button>}
      </div>
      {alerts.length === 0 ? <div className="card"><p className="muted">No alerts yet. That's good news.</p></div> : alerts.map(a => (
        <div key={a.id} className={`warning ${a.level}`}>
          <div className="level">{LEVEL_LABEL[a.level]}</div>
          <h3>{a.title}</h3>
          <p className="muted" style={{ margin: 0 }}>{a.at ? a.at.toLocaleString() : 'just now'} · Please check on them.</p>
        </div>
      ))}
      <button className="btn ghost" onClick={onLeave}>Leave this care circle</button>
    </div>
  );
}
