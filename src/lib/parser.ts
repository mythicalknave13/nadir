import { ALIAS_INDEX, BY_ID, matchUnit, type Analyte } from './dictionary';

export type UnitSource = 'printed' | 'inferred' | 'assumed' | 'none';
export type RowSource = 'dictionary' | 'generic' | 'ai' | 'calculated';

export interface LabRow {
  analyteId: string | null;
  label: string;
  rawLine: string;
  valueText: string;
  value: number;
  unitText: string;
  unitSource: UnitSource;
  /** value in the analyte's canonical unit (null if it cannot be converted safely) */
  canonical: number | null;
  refText: string;
  refLow: number | null;
  refHigh: number | null;
  /** printed flag or computed against the lab's own range */
  flag: 'H' | 'L' | null;
  source: RowSource;
  issues: string[];
}

const NUM = String.raw`\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+`;
const NUM_RE = new RegExp(`(?<![\\w.])(${NUM})(?![\\w])`, 'g');
const RANGE_RE = new RegExp(`(${NUM})\\s*(?:-|–|—|to)\\s*(${NUM})`, 'i');
const UPPER_RE = new RegExp(`(?:<|≤|<=|up\\s*to|upto|less\\s*than)\\s*(${NUM})`, 'i');
const LOWER_RE = new RegExp(`(?:>|≥|>=|more\\s*than|greater\\s*than)\\s*(${NUM})`, 'i');
const FLAG_RE = /^\s*(?:\(?\b(H|L|High|Low|HIGH|LOW)\b\)?|([↑↓*]))/;

export const toNum = (s: string) => Number(s.replace(/,/g, ''));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function findAlias(lower: string): { id: string; index: number; length: number } | null {
  for (const { alias, id } of ALIAS_INDEX) {
    // UK reports print plain "Bilirubin" for total bilirubin; never let it swallow a direct/indirect line
    if (alias === 'bilirubin' && /\b(?:direct|indirect|conjugated|unconjugated)\b/.test(lower)) continue;
    const re = new RegExp(`(?<![a-z0-9])${escapeRe(alias)}(?![a-z])`, 'i');
    const m = re.exec(lower);
    if (m) return { id, index: m.index, length: alias.length };
  }
  return null;
}

interface Parsed { valueText: string; unitText: string; refText: string; refLow: number | null; refHigh: number | null; flag: 'H' | 'L' | null }

/** Parse "<value> <flag?> <unit?> <range?> <unit?>" from the text after the test name. */
export function parseTail(tail: string): Parsed | null {
  // drop leading bracketed abbreviation e.g. "(TLC)" and separators
  let t = tail.replace(/^\s*\([^)]*\)/, '').replace(/^[\s:.\-–]+/, '');
  NUM_RE.lastIndex = 0;
  const m = NUM_RE.exec(t);
  if (!m) return null;
  // The value should come early; if there's a lot of words before it, it's probably not a result row.
  if (m.index > 12) return null;
  const valueText = m[1];
  let rest = t.slice(m.index + m[0].length);
  let flag: Parsed['flag'] = null;
  const f = FLAG_RE.exec(rest);
  if (f) {
    const s = (f[1] ?? f[2] ?? '').toLowerCase();
    flag = s.startsWith('h') || s === '↑' ? 'H' : s.startsWith('l') || s === '↓' ? 'L' : null;
    rest = rest.slice(f[0].length);
  }
  let refText = '', refLow: number | null = null, refHigh: number | null = null;
  let unitText = '';
  const r = RANGE_RE.exec(rest) ?? UPPER_RE.exec(rest) ?? LOWER_RE.exec(rest);
  if (r) {
    refText = r[0].trim();
    if (r.length >= 3 && r[2] !== undefined) { refLow = toNum(r[1]); refHigh = toNum(r[2]); }
    else if (UPPER_RE.test(r[0])) refHigh = toNum(r[1]);
    else refLow = toNum(r[1]);
    unitText = rest.slice(0, r.index).trim();
    if (!unitText) unitText = rest.slice(r.index + r[0].length).trim();
  } else {
    unitText = rest.trim();
  }
  unitText = unitText.replace(/^[:\-–\s]+|[\s:]+$/g, '').split(/\s{2,}/)[0] ?? '';
  return { valueText, unitText, refText, refLow, refHigh, flag };
}

function convert(analyte: Analyte, value: number, unitText: string): { factor: number | null; source: UnitSource; label: string } {
  const u = matchUnit(analyte, unitText);
  if (u) return { factor: u.toCanonical, source: 'printed', label: unitText };
  if (analyte.magnitudeHints) {
    const h = analyte.magnitudeHints.find(h => value <= h.max)!;
    return { factor: h.toCanonical, source: 'inferred', label: h.label };
  }
  const distinct = new Set(analyte.units.map(d => d.toCanonical));
  if (distinct.size === 1) return { factor: [...distinct][0], source: unitText ? 'assumed' : 'none', label: analyte.canonicalUnit };
  return { factor: null, source: 'none', label: unitText };
}

/** Recompute flag against the lab's own printed range when the lab didn't print one. */
function flagFromRange(value: number, low: number | null, high: number | null): 'H' | 'L' | null {
  if (high !== null && value > high) return 'H';
  if (low !== null && value < low) return 'L';
  return null;
}

export function parseLine(line: string): LabRow | null {
  const clean = line.replace(/\s+/g, ' ').trim();
  if (clean.length < 3) return null;
  const lower = clean.toLowerCase();
  const hit = findAlias(lower);
  if (hit) {
    let analyte = BY_ID[hit.id];
    const p = parseTail(clean.slice(hit.index + hit.length));
    if (!p) return null;
    let value = toNum(p.valueText);
    // "Neutrophils 3.2 x10^3/µL" is an absolute count printed under the % name
    if (hit.id === 'neut_pct' && (value > 100 || matchUnit(BY_ID.anc, p.unitText))) analyte = BY_ID.anc;
    const c = convert(analyte, value, p.unitText);
    const canonical = c.factor === null ? null : round(value * c.factor);
    const refLow = p.refLow === null || c.factor === null ? p.refLow : round(p.refLow * c.factor);
    const refHigh = p.refHigh === null || c.factor === null ? p.refHigh : round(p.refHigh * c.factor);
    const row: LabRow = {
      analyteId: analyte.id, label: analyte.name, rawLine: line, valueText: p.valueText, value,
      unitText: c.label, unitSource: c.source, canonical,
      refText: p.refText, refLow, refHigh,
      flag: p.flag ?? (canonical !== null ? flagFromRange(canonical, refLow, refHigh) : flagFromRange(value, p.refLow, p.refHigh)),
      source: 'dictionary', issues: [],
    };
    row.issues = groundingIssues(row, line);
    return row;
  }
  // Tier 1 generic: "Some Test Name   12.3  unit   10 - 20"
  const g = /^([A-Za-z][A-Za-z0-9 ,.()/%'+-]{2,60}?)\s*[:\-–]?\s+((?:\d|\.\d).*)$/.exec(clean);
  if (g) {
    const p = parseTail(g[2]);
    if (p && (p.refLow !== null || p.refHigh !== null)) {
      const value = toNum(p.valueText);
      return {
        analyteId: null, label: g[1].trim(), rawLine: line, valueText: p.valueText, value,
        unitText: p.unitText, unitSource: p.unitText ? 'printed' : 'none', canonical: null,
        refText: p.refText, refLow: p.refLow, refHigh: p.refHigh,
        flag: p.flag ?? flagFromRange(value, p.refLow, p.refHigh), source: 'generic', issues: [],
      };
    }
  }
  return null;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Grounding check: every value must appear verbatim in its source line, convert to a known unit,
 * and be physically plausible. Rows with issues are shown to the user for confirmation and are
 * never used by red-flag rules until confirmed.
 */
export function groundingIssues(row: LabRow, sourceLine: string): string[] {
  const issues: string[] = [];
  if (!sourceLine.includes(row.valueText)) issues.push('Value not found in the report text');
  if (row.analyteId) {
    const a = BY_ID[row.analyteId];
    if (row.canonical === null) issues.push(`Unit "${row.unitText || 'missing'}" not recognised`);
    else if (row.canonical < a.plausible[0] || row.canonical > a.plausible[1]) issues.push('Value is outside the physically possible range; likely a reading error');
    if (row.unitSource === 'inferred') issues.push(`Unit not printed; inferred as ${row.unitText} from the number's size`);
  }
  return issues;
}

/** ANC = WBC × neutrophil% when the lab didn't print it. */
export function addCalculatedRows(rows: LabRow[]): LabRow[] {
  const has = (id: string) => rows.find(r => r.analyteId === id);
  if (!has('anc')) {
    const wbc = has('wbc'), pct = has('neut_pct');
    if (wbc?.canonical != null && pct?.canonical != null) {
      const anc = Math.round(wbc.canonical * pct.canonical / 100);
      rows.push({
        analyteId: 'anc', label: BY_ID.anc.name, rawLine: `${wbc.rawLine.trim()} × ${pct.rawLine.trim()}`,
        valueText: String(anc), value: anc, unitText: 'cells/µL', unitSource: 'printed', canonical: anc,
        refText: '', refLow: null, refHigh: null, flag: null, source: 'calculated',
        issues: [...wbc.issues, ...pct.issues],
      });
    }
  }
  return rows;
}

export interface ParseResult { rows: LabRow[]; unparsedCandidates: string[] }

/** Lines that look like result rows (a word then a number) but that the dictionary couldn't read. */
const CANDIDATE_RE = /^[A-Za-z][A-Za-z .()/-]{2,50}\s+[<>]?\d/;

export function parseReport(lines: string[]): ParseResult {
  const rows: LabRow[] = [];
  const unparsedCandidates: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const row = parseLine(line);
    if (row) {
      const key = row.analyteId ?? row.label.toLowerCase();
      if (seen.has(key)) continue; // first occurrence wins (summary tables repeat values)
      seen.add(key);
      rows.push(row);
    } else if (CANDIDATE_RE.test(line.trim())) {
      unparsedCandidates.push(line.trim());
    }
  }
  return { rows: addCalculatedRows(rows), unparsedCandidates };
}
