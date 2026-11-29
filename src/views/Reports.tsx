import { Fragment, useRef, useState } from 'react';
import type { CycleInfo, TreatmentPlan } from '../lib/calendar';
import { extractFromPdf, type ExtractResult } from '../lib/extract';
import { BY_ID } from '../lib/dictionary';
import type { LabRow } from '../lib/parser';
import { labWarnings, sortWarnings, RULES_CONFIG } from '../lib/rules';
import { redact, sameName } from '../lib/redact';
import { runHybrid, BlockedError, type RouteEntry } from '../lib/hybrid';
import { directionOf, fallbackExplanation, guardExplanation, OPENING } from '../lib/guard';
import { setPrefs } from '../lib/policy';
import { saveReport, deleteReport, saveSettings, type CheckIn, type Settings, type StoredReport } from '../lib/store';
import { sendCircleAlert } from '../lib/circle';
import { RoutePill, WarningCard, useRouteLog, usePrefs } from './common';

const SAMPLES = [
  { file: 'sample-kochi-nadir-day10.pdf', label: 'Indian lab · day 10 CBC (low counts)' },
  { file: 'sample-kochi-prechemo.pdf', label: 'Indian lab · before chemo (CBC + LFT + KFT)' },
  { file: 'sample-uk-fbc.pdf', label: 'UK lab · FBC + U&E in SI units' },
];

type Step = 'read' | 'redact' | 'parse' | 'ai' | 'check';
const STEP_LABEL: Record<Step, string> = {
  read: 'Reading the PDF on this device',
  redact: 'Removing name, phone and patient ID',
  parse: 'Matching tests with the built-in dictionary',
  ai: 'AI reads anything the dictionary missed',
  check: 'Checking every value against the report',
};

export function Reports({ plan, ci, reports, checkins, settings, onChange }: {
  plan: TreatmentPlan; ci: CycleInfo | null; reports: StoredReport[]; checkins: CheckIn[]; settings: Settings; onChange: () => void;
}) {
  const [busy, setBusy] = useState<Step | null>(null);
  const [result, setResult] = useState<(ExtractResult & { fileName: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanPrompt, setScanPrompt] = useState<{ buf: ArrayBuffer; name: string } | null>(null);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const log = useRouteLog();
  const [aiEntry, setAiEntry] = useState<RouteEntry | undefined>();

  async function process(buf: ArrayBuffer, name: string, allowScanToCloud = false) {
    setError(null); setResult(null); setAiEntry(undefined);
    try {
      for (const s of ['read', 'redact', 'parse'] as Step[]) { setBusy(s); await new Promise(r => setTimeout(r, 250)); }
      const before = log[0]?.id ?? 0;
      setBusy('ai');
      const res = await extractFromPdf(buf, settings.lang, { allowScanToCloud });
      setAiEntry(log.find(e => e.id > before));
      setBusy('check'); await new Promise(r => setTimeout(r, 250));
      if (!res.hasTextLayer && !res.rows.length) { setScanPrompt({ buf, name }); setBusy(null); return; }
      setResult({ ...res, fileName: name });
    } catch (e) { setError((e as Error).message); }
    setBusy(null);
  }

  const onFile = async (f: File) => process(await f.arrayBuffer(), f.name);
  const loadSample = async (file: string) => { const r = await fetch(`/samples/${file}`); process(await r.arrayBuffer(), file); };

  async function confirm(rows: LabRow[], collectedOn: string) {
    const rep: StoredReport = { id: crypto.randomUUID(), addedAt: new Date().toISOString(), collectedOn, fileName: result!.fileName, rows, confirmed: true };
    await saveReport(rep);
    const recentFever = checkins.some(c => (c.tempC ?? 0) >= RULES_CONFIG.feverC && Date.now() - new Date(c.at).getTime() < 48 * 3600e3);
    const urgent = labWarnings(rows, { recentFever, ci }).filter(w => w.level === 'call_now' || w.level === 'today');
    if (urgent.length && settings.circleCode) sendCircleAlert(settings.circleCode, urgent[0].level, urgent[0].title).catch(() => {});
    setResult(null); onChange();
  }

  return (
    <div>
      <div className="card">
        <h2>Add a lab report</h2>
        <p className="muted">PDFs from your lab or WhatsApp. The file is read on this device and is never uploaded.</p>
        <div className={`dropzone ${over ? 'over' : ''}`} style={{ marginTop: 12 }}
          onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}>
          <p style={{ fontWeight: 600 }}>Drop a PDF here</p>
          <button className="btn" onClick={() => fileRef.current?.click()}>Choose PDF</button>
          <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
        </div>
        <p className="muted" style={{ marginTop: 12 }}>No report handy? Try a sample (fictional patients):</p>
        <div className="chips">{SAMPLES.map(s => <button key={s.file} className="chip" onClick={() => loadSample(s.file)}>{s.label}</button>)}</div>
      </div>

      {busy && (
        <div className="card">
          <h3>Reading your report</h3>
          <ul className="steps">
            {(Object.keys(STEP_LABEL) as Step[]).map((s, i, arr) => {
              const idx = arr.indexOf(busy);
              return <li key={s} className={i < idx ? 'done' : i === idx ? 'active' : ''}><span className="dot">{i < idx ? '✓' : i + 1}</span>{STEP_LABEL[s]}</li>;
            })}
          </ul>
        </div>
      )}

      {scanPrompt && (
        <div className="card">
          <h3>This PDF is a scanned image</h3>
          <p>Reading a scan needs the cloud AI model, and it will see the whole page, <b>including your name</b>. Text-based PDFs (most lab downloads) are read fully on this device instead.</p>
          <div className="row">
            <button className="btn" onClick={() => { const s = scanPrompt; setScanPrompt(null); process(s.buf, s.name, true); }}>Use cloud for this scan</button>
            <button className="btn ghost" onClick={() => setScanPrompt(null)}>Cancel</button>
          </div>
        </div>
      )}

      {error && <div className="warning today"><h3>Couldn't read that file</h3><p>{error}</p></div>}

      {result && <Review result={result} aiEntry={aiEntry} lang={settings.lang} onConfirm={confirm} onCancel={() => setResult(null)} ci={ci} savedName={settings.patientName}
        onSaveName={async n => { await saveSettings({ ...settings, patientName: n }); onChange(); }} />}


      {reports.map(r => (
        <div className="card" key={r.id}>
          <div className="spread"><div><h3>{r.collectedOn}</h3><p className="muted">{r.fileName} · {r.rows.length} values</p></div>
            <button className="btn small ghost" onClick={async () => { await deleteReport(r.id); onChange(); }}>Delete</button></div>
          <ValuesTable rows={r.rows} lang={settings.lang} />
        </div>
      ))}
      {plan && null}
    </div>
  );
}

function Review({ result, aiEntry, lang, onConfirm, onCancel, ci, savedName, onSaveName }: { result: ExtractResult & { fileName: string }; aiEntry?: RouteEntry; lang: Settings['lang']; onConfirm: (rows: LabRow[], d: string) => void; onCancel: () => void; ci: CycleInfo | null; savedName?: string; onSaveName: (n: string) => void }) {
  const [rows, setRows] = useState(result.rows);
  const [date, setDate] = useState(normaliseDate(result.collectedOn));
  const needsCheck = rows.filter(r => r.issues.length);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const allChecked = needsCheck.every(r => checked[rows.indexOf(r)]);
  const reportName = result.nameOnReport;
  const mismatch = !!(reportName && savedName && !sameName(reportName, savedName));
  const [stillMine, setStillMine] = useState(false);
  const preview = sortWarnings(labWarnings(rows.filter((r, i) => !r.issues.length || checked[i]).map(r => ({ ...r, issues: [] })), { recentFever: false, ci }));

  return (
    <div className="card">
      <div className="spread"><h2>Check the values</h2>{result.aiUsed && <RoutePill entry={aiEntry} />}</div>
      <p className="muted">{rows.length} values found · {result.redactions} personal detail{result.redactions === 1 ? '' : 's'} removed before any AI step{result.aiUsed ? '' : ' · no AI needed, the built-in dictionary read everything'}.</p>
      {result.aiNote && <div className="notice">{result.aiNote}</div>}
      {reportName && !mismatch && <div className="name-check">
        <span>Name on report: <b>{reportName}</b> <span className="muted">· shown only on this device</span></span>
        {savedName ? <span className="pill device">✓ Matches your name</span> : <button className="btn small secondary" onClick={() => onSaveName(reportName)}>That's me, remember my name</button>}
      </div>}
      {mismatch && <div className="warning today" role="alert">
        <div className="level">Check whose report this is</div>
        <h3>This report is for {reportName}, not {savedName}</h3>
        <p style={{ margin: 0 }}>Saving someone else's results would mix them into your history and patterns. Discard it unless the name is just spelt differently.</p>
        <label className="row" style={{ marginTop: 8, flexWrap: 'nowrap' }}><input type="checkbox" checked={stillMine} onChange={e => setStillMine(e.target.checked)} /> <span>It is my report (the name is spelt differently)</span></label>
      </div>}
      <label className="field" style={{ maxWidth: 260, marginTop: 10 }}>Date the sample was taken
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
      </label>
      <ValuesTable rows={rows} lang={lang} checkable={{ checked, setChecked }} onRemove={i => setRows(rows.filter((_, j) => j !== i))} />
      {needsCheck.length > 0 && <div className="notice" style={{ marginTop: 10 }}>Tick the {needsCheck.length} highlighted value{needsCheck.length > 1 ? 's' : ''} once you've compared them with your report, or remove them. Unchecked values are never used for warnings.</div>}
      {preview.length > 0 && <div style={{ marginTop: 14 }}><h3 style={{ marginBottom: 8 }}>What this report means</h3>{preview.map(w => <WarningCard key={w.id} w={w} />)}</div>}
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn" disabled={!allChecked || !date || (mismatch && !stillMine)} onClick={() => onConfirm(rows.map((r, i) => (checked[i] ? { ...r, issues: [] } : r)), date)}>Save report</button>
        <button className="btn ghost" onClick={onCancel}>Discard</button>
      </div>
    </div>
  );
}

function normaliseDate(s?: string): string {
  if (!s) return new Date().toISOString().slice(0, 10);
  const m = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(s);
  if (m) { const y = m[3].length === 2 ? `20${m[3]}` : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  const d = new Date(s); return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

function ValuesTable({ rows, lang, checkable, onRemove }: { rows: LabRow[]; lang: Settings['lang']; checkable?: { checked: Record<number, boolean>; setChecked: (c: Record<number, boolean>) => void }; onRemove?: (i: number) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <table className="values" style={{ marginTop: 10 }}>
      <thead><tr><th>Test</th><th>Result</th><th className="hide-sm">Lab's range</th><th></th></tr></thead>
      <tbody>
        {rows.map((r, i) => (<Fragment key={i}>
          <tr style={r.issues.length && checkable && !checkable.checked[i] ? { background: 'var(--amber-bg)' } : undefined}>
            <td>
              <b>{r.label}</b>{r.source === 'calculated' && <span className="muted"> (calculated)</span>}{r.source === 'ai' && <span className="muted"> (read by AI)</span>}
              {r.issues.map((x, k) => <div className="issue" key={k}>⚠ {x}</div>)}
            </td>
            <td><span className={r.flag ? `flag-${r.flag}` : ''}>{r.valueText} {r.flag === 'H' ? '↑' : r.flag === 'L' ? '↓' : ''}</span><div className="muted" style={{ fontSize: '0.78rem' }}>{r.unitText}</div></td>
            <td className="hide-sm muted">{r.refText || '—'}</td>
            <td style={{ whiteSpace: 'nowrap' }}>
              {checkable && r.issues.length > 0 && <label className="row" style={{ gap: 4, fontSize: '0.8rem' }}><input type="checkbox" checked={!!checkable.checked[i]} onChange={e => checkable.setChecked({ ...checkable.checked, [i]: e.target.checked })} />OK</label>}
              <button className="btn small ghost" onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Hide' : 'Explain'}</button>
              {onRemove && <button className="btn small ghost" onClick={() => onRemove(i)} aria-label={`Remove ${r.label}`}>✕</button>}
            </td>
          </tr>
          {open === i && <tr><td colSpan={4} style={{ paddingTop: 0 }}><Explain row={r} lang={lang} /></td></tr>}
        </Fragment>))}
      </tbody>
    </table>
  );
}

function Explain({ row, lang }: { row: LabRow; lang: Settings['lang'] }) {
  const [text, setText] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [entry, setEntry] = useState<RouteEntry | undefined>();
  const [learn, setLearn] = useState<{ text: string; entry?: RouteEntry } | null>(null);
  const [loading, setLoading] = useState(false);
  const prefs = usePrefs();
  const a = row.analyteId ? BY_ID[row.analyteId] : null;
  const dir = directionOf(row);
  const ask = async () => {
    setLoading(true); setBlocked(null); setNote(null);
    const prompt = redact(`Test: ${row.label}. Result: ${row.valueText} ${row.unitText}. Lab's normal range: ${row.refText || 'not printed'}. The person is on chemotherapy.`).text;
    try {
      const { text, entry } = await runHybrid('explain', prompt, {
        lang,
        system: `Explain this blood test result to a chemotherapy patient or family member in ${lang === 'ml' ? 'Malayalam' : lang === 'hi' ? 'Hindi' : 'plain English'}, in at most 3 short sentences.${lang === 'en' ? ` Begin with exactly: "${OPENING[dir]}"` : ''} Be calm and factual. Only use numbers that appear in the result. Do not diagnose, do not suggest treatment or doses, and end by saying their care team can explain what it means for them.`,
      });
      setEntry(entry);
      const g = guardExplanation(text, row, lang);
      if (g.ok) setText(text);
      else { setText(fallbackExplanation(row)); setNote(`AI answer withheld because ${g.reason}. Showing the checked facts instead.`); }
    } catch (e) {
      if (e instanceof BlockedError) setBlocked(e.message);
      else setText(fallbackExplanation(row));
    }
    setLoading(false);
  };
  const askLearn = async () => {
    if (!a) return;
    try {
      const prompt = redact(`What is the "${a.name}" blood test and why is it checked during chemotherapy? Answer in 2 short sentences for a family member.`).text;
      const { text, entry } = await runHybrid('learn', prompt, { lang: 'en', system: 'General health education. Do not give personal medical advice.' });
      setLearn({ text, entry });
    } catch (e) { setLearn({ text: (e as Error).message }); }
  };
  return (
    <div className="explain">
      {a && <p style={{ marginTop: 0 }}>{a.plain}</p>}
      {text ? <><p>{text}</p>{note && <p className="muted" style={{ fontSize: '0.8rem' }}>{note}</p>}<RoutePill entry={entry} /></>
        : <button className="btn small secondary" disabled={loading} onClick={ask}>{loading ? 'Explaining…' : `Explain my result${lang !== 'en' ? (lang === 'ml' ? ' in Malayalam' : ' in Hindi') : ''}`}</button>}
      {blocked && (
        <div className="notice" style={{ marginTop: 8 }}>
          <p style={{ margin: 0 }}>{blocked}</p>
          <p style={{ margin: '6px 0 0' }}>{fallbackExplanation(row)}</p>
          {!prefs.neverCloud && !prefs.cloudConsent && <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => { setPrefs({ cloudConsent: true }); setBlocked(null); }}>Allow cloud AI (personal details removed)</button>}
        </div>
      )}
      {a && !learn && <button className="btn small ghost" style={{ marginLeft: 8 }} onClick={askLearn} title="Sends only the test name, never your result">What is this test?</button>}
      {learn && <div style={{ marginTop: 8 }}><p className="muted" style={{ marginBottom: 4 }}>{learn.text}</p><RoutePill entry={learn.entry} /><div className="muted" style={{ fontSize: '0.72rem' }}>Only the test name was sent. Your result was not.</div></div>}
    </div>
  );
}

