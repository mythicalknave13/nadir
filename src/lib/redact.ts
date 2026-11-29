// Rule-based redaction. Runs on every device (no model needed), before ANY text can reach the cloud.

export type RedactedText = string & { readonly __redacted: unique symbol };

export interface RedactionResult {
  text: RedactedText;
  removed: { kind: string; count: number }[];
}

const LABELLED_FIELDS: { kind: string; re: RegExp }[] = [
  // "Patient Name : Mrs. X", "Name: X", "Pt. Name - X"
  { kind: 'name', re: /^(\s*(?:patient'?s?\s*name|pt\.?\s*name|name\s*of\s*patient|name|patient)\s*[:\-–]\s*).+$/gim },
  { kind: 'name', re: /^(\s*)(?:mr|mrs|ms|miss|master|baby|smt|shri|sri)\.?\s+[a-z][a-z .]+$/gim },
  { kind: 'id', re: /^(\s*(?:uhid|mrn|patient\s*id|pid|lab\s*(?:no|id)|sample\s*(?:no|id)|reg(?:istration)?\.?\s*(?:no|id)|barcode|visit\s*(?:no|id)|accession\s*(?:no|id)|ip\s*no|op\s*no|crn)\.?\s*[:\-–#]?\s*).+$/gim },
  { kind: 'phone', re: /^(\s*(?:phone|mobile|mob|contact|tel)\.?\s*(?:no\.?)?\s*[:\-–]?\s*).+$/gim },
  { kind: 'address', re: /^(\s*(?:address|addr)\.?\s*[:\-–]\s*).+$/gim },
  { kind: 'doctor', re: /^(\s*(?:ref(?:erred)?\.?\s*(?:by)?|referring\s*doctor|consultant)\s*[:\-–]?\s*)(?:dr\.?).+$/gim },
  { kind: 'age/sex', re: /^(\s*(?:age\s*\/\s*sex|age\s*\/\s*gender|age|sex|gender|dob|d\.o\.b\.?|date\s*of\s*birth)\s*[:\-–]\s*).+$/gim },
];

const INLINE: { kind: string; re: RegExp }[] = [
  { kind: 'email', re: /[\w.+-]+@[\w-]+\.[\w.]+/g },
  { kind: 'phone', re: /(?:\+?91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/g },
  { kind: 'id', re: /(?<!\d)\d{4}\s\d{4}\s\d{4}(?!\d)/g }, // Aadhaar-shaped
  { kind: 'name', re: /\b(?:mr|mrs|ms|smt|shri)\.\s+[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z.]+){0,3}/g },
  { kind: 'id', re: /\b(?:UHID|MRN)[:\s#-]*[A-Z0-9-]{4,}\b/gi },
];

const TITLES = /^(?:mr|mrs|ms|miss|master|baby|smt|shri|sri|dr)\.?\s+/i;
/** The patient name printed on a report, read on this device only (never sent anywhere). Used to catch someone else's report. */
export function nameOnReport(text: string): string | undefined {
  const m = /^\s*(?:patient'?s?\s*name|pt\.?\s*name|name\s*of\s*patient|name|patient)\s*[:\-–]\s*(.+)$/im.exec(text);
  const raw = m?.[1].split(/\s{2,}|\t|\b(?:age|sex|gender|uhid|mrn|mobile|dob)\b/i)[0].trim();
  const name = raw?.replace(TITLES, '').replace(/[^A-Za-z .'-]/g, '').trim();
  return name && name.length >= 3 ? name : undefined;
}

/** Same person? Every word of the shorter name appears in the longer one (ignores titles, case and order). */
export function sameName(a: string, b: string): boolean {
  const words = (s: string) => s.replace(TITLES, '').toLowerCase().split(/[\s.]+/).filter(w => w.length > 1);
  const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length);
  return x.length > 0 && x.every(w => y.includes(w));
}

export function redact(input: string): RedactionResult {
  const counts = new Map<string, number>();
  const bump = (k: string) => counts.set(k, (counts.get(k) ?? 0) + 1);
  let text = input;
  for (const { kind, re } of LABELLED_FIELDS) {
    text = text.replace(re, (_m, prefix: string) => { bump(kind); return `${prefix ?? ''}[${kind.toUpperCase()} REMOVED]`; });
  }
  for (const { kind, re } of INLINE) {
    text = text.replace(re, () => { bump(kind); return `[${kind.toUpperCase()} REMOVED]`; });
  }
  return {
    text: text as RedactedText,
    removed: [...counts.entries()].map(([kind, count]) => ({ kind, count })),
  };
}

/**
 * Leak gate detector: finds identifiers still present in text that is about to leave the device.
 * Placeholders like "[NAME REMOVED]" are ignored. `secrets` are extra strings known on this device
 * (for example the patient name typed in Plan) that must never be sent.
 */
export function findIdentifiers(text: string, secrets: string[] = []): string[] {
  const hits = new Set<string>();
  for (const { kind, re } of LABELLED_FIELDS) {
    for (const m of text.matchAll(new RegExp(re.source, re.flags))) {
      const value = m[0].slice((m[1] ?? '').length).trim();
      if (value && !/^\[[A-Z/ ]+ REMOVED\]$/.test(value)) hits.add(kind);
    }
  }
  for (const { kind, re } of INLINE) {
    if (new RegExp(re.source, re.flags).test(text)) hits.add(kind);
  }
  const lower = text.toLowerCase();
  for (const s of secrets) {
    const t = s.trim().toLowerCase();
    if (t.length >= 3 && lower.includes(t)) hits.add('known personal detail');
  }
  return [...hits];
}
