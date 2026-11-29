/** First-run welcome, shown once before setup. Mirrors the iOS "What's New" pattern. */
const POINTS = [
  { icon: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8', color: '#FF9500', title: 'Know where you are in the cycle', text: 'See the low-immunity days coming, and what to watch for.' },
  { icon: 'M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5', color: '#007AFF', title: 'Understand your lab reports', text: "Plain words for each result, checked against your lab's own range." },
  { icon: 'M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z', color: 'var(--tint)', title: 'Private by design', text: 'Reports are read on this device. Nothing leaves without your say.' },
];

const LANGS = [['en', 'English'], ['ml', 'മലയാളം'], ['hi', 'हिन्दी']] as const;

export function Welcome({ onContinue, lang, onLang }: { onContinue: () => void; lang: 'en' | 'ml' | 'hi'; onLang: (l: 'en' | 'ml' | 'hi') => void }) {
  return (
    <div className="welcome">
      <div className="welcome-icon" aria-hidden>
        <svg width="56" height="56" viewBox="0 0 24 24"><path d="M3 7 C 8 7, 9 18, 12 18 S 16 7, 21 7" fill="none" stroke="#F2C14E" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </div>
      <h1>Welcome to Nadir</h1>
      <p className="welcome-sub">A calm companion for the weeks between chemo cycles.</p>
      <div className="welcome-lang" role="group" aria-label="Language for explanations">
        <span>Explanations in</span>
        <div className="chips">
          {LANGS.map(([v, l]) => <button key={v} lang={v} className={`chip ${lang === v ? 'on' : ''}`} aria-pressed={lang === v} onClick={() => onLang(v)}>{l}</button>)}
        </div>
        {lang !== 'en' && <small>Lab results are explained in {lang === 'ml' ? 'Malayalam' : 'Hindi'}. Warnings and app text stay in checked English for now.</small>}
      </div>
      <ul className="welcome-points">
        {POINTS.map(p => (
          <li key={p.title}>
            <svg aria-hidden width="34" height="34" viewBox="0 0 24 24"><path d={p.icon} fill="none" stroke={p.color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span><b>{p.title}</b><span>{p.text}</span></span>
          </li>
        ))}
      </ul>
      <div className="welcome-foot">
        <p>Nadir does not diagnose or treat. Your care team decides.</p>
        <button className="btn block" onClick={onContinue}>Continue</button>
        <a className="btn ghost block welcome-sample" href="/?judge">Try a sample patient</a>
      </div>
    </div>
  );
}
