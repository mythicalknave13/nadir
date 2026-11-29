// Full report pipeline: PDF text → redaction → dictionary parse → AI only for leftovers → grounding.
import { parseLine, parseReport, groundingIssues, addCalculatedRows, type LabRow } from './parser';
import { nameOnReport, redact } from './redact';
import { runHybrid, type UiLang } from './hybrid';
import { readPdf } from './pdf';

export interface ExtractResult {
  rows: LabRow[];
  hasTextLayer: boolean;
  redactions: number;
  aiUsed: boolean;
  aiNote?: string;
  collectedOn?: string;
  nameOnReport?: string; // read on this device only, never sent
}

const SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      line: { type: 'string' }, test: { type: 'string' }, value: { type: 'string' },
      unit: { type: 'string' }, range: { type: 'string' },
    },
    required: ['line', 'test', 'value'],
  },
};

const SYSTEM = 'You read lines from a blood test report. Return a JSON array. For each line that is a test result, give: line (copied exactly), test (the test name), value (the number exactly as printed), unit, range (reference range as printed). Never guess or calculate values. Skip lines that are not results.';

export async function extractFromPdf(buf: ArrayBuffer, lang: UiLang, opts: { allowScanToCloud: boolean }): Promise<ExtractResult> {
  const pdf = await readPdf(buf);
  if (!pdf.hasTextLayer) {
    if (!pdf.firstPageJpeg || !opts.allowScanToCloud) return { rows: [], hasTextLayer: false, redactions: 0, aiUsed: false, aiNote: 'This PDF is a scanned image.' };
    return extractFromScan(pdf.firstPageJpeg, lang);
  }
  const full = pdf.lines.join('\n');
  const red = redact(full);
  const redactions = red.removed.reduce((n, r) => n + r.count, 0);
  const lines = red.text.split('\n');
  const { rows, unparsedCandidates } = parseReport(lines);
  let aiUsed = false, aiNote: string | undefined;
  if (unparsedCandidates.length) {
    aiUsed = true;
    try {
      const prompt = redact(unparsedCandidates.slice(0, 40).join('\n')).text;
      const { text } = await runHybrid('extract', prompt, { lang, json: true, schema: SCHEMA, system: SYSTEM, redactions });
      const items = safeJson(text) as { line: string; test: string; value: string; unit?: string; range?: string }[];
      const known = new Set(rows.map(r => r.analyteId ?? r.label.toLowerCase()));
      for (const it of items ?? []) {
        const src = unparsedCandidates.find(l => l === it.line?.trim()) ?? unparsedCandidates.find(l => l.includes(it.value) && l.toLowerCase().includes((it.test ?? '').toLowerCase().slice(0, 6)));
        if (!src) continue; // grounding: the model must point at a real line
        const row = parseLine(`${it.test} ${it.value} ${it.unit ?? ''} ${it.range ?? ''}`) ?? genericRow(it, src);
        if (!row) continue;
        const key = row.analyteId ?? row.label.toLowerCase();
        if (known.has(key)) continue;
        row.rawLine = src; row.source = 'ai';
        row.issues = groundingIssues(row, src);
        if (!row.issues.length) row.issues.push('Read by AI; please check against your report');
        rows.push(row); known.add(key);
      }
      addCalculatedRows(rows);
    } catch (e) {
      aiNote = (e as Error).name === 'BlockedError'
        ? `${unparsedCandidates.length} extra line(s) were not read by AI: ${(e as Error).message} Check them against your report.`
        : `AI reading of ${unparsedCandidates.length} extra line(s) failed: ${(e as Error).message}`;
    }
  }
  const date = /(?:collected|collection|sample\s*date|reported|date)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i.exec(full)?.[1];
  return { rows, hasTextLayer: true, redactions, aiUsed, aiNote, collectedOn: date, nameOnReport: nameOnReport(full) };
}

async function extractFromScan(jpeg: string, lang: UiLang): Promise<ExtractResult> {
  const prompt = redact('Read every blood test result in this report image.').text;
  const { text } = await runHybrid('scan', prompt, { lang, consentOnce: true, json: true, schema: SCHEMA, system: SYSTEM, image: { mimeType: 'image/jpeg', data: jpeg } });
  const items = safeJson(text) as { test: string; value: string; unit?: string; range?: string }[];
  const rows: LabRow[] = [];
  for (const it of items ?? []) {
    const row = parseLine(`${it.test} ${it.value} ${it.unit ?? ''} ${it.range ?? ''}`);
    if (!row) continue;
    row.source = 'ai';
    row.issues = [...row.issues, 'Read from a scanned image; please check every value against your report'];
    rows.push(row);
  }
  return { rows: addCalculatedRows(rows), hasTextLayer: false, redactions: 0, aiUsed: true };
}

function genericRow(it: { test: string; value: string; unit?: string; range?: string }, src: string): LabRow | null {
  const v = Number(String(it.value).replace(/,/g, ''));
  if (!it.test || Number.isNaN(v)) return null;
  return { analyteId: null, label: it.test.trim(), rawLine: src, valueText: String(it.value), value: v, unitText: it.unit ?? '', unitSource: it.unit ? 'printed' : 'none',
    canonical: null, refText: it.range ?? '', refLow: null, refHigh: null, flag: null, source: 'ai', issues: [] };
}

function safeJson(t: string): unknown {
  try { return JSON.parse(t); } catch {
    const m = /\[[\s\S]*\]/.exec(t); if (m) { try { return JSON.parse(m[0]); } catch { /* fallthrough */ } }
    return [];
  }
}
