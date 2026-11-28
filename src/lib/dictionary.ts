// Test-name and unit dictionary.
// Tier 1: anything with a printed reference range is handled generically by the parser.
// Tier 2 (below): oncology-relevant analytes with aliases, unit conversion and plausibility limits.
// Tier 3: tumour markers, trend-only, never alarm.

export type Panel = 'CBC' | 'LFT' | 'KFT' | 'ELECTROLYTES' | 'OTHER' | 'TUMOUR_MARKER';

export interface UnitDef {
  /** lower-case patterns that identify this unit as printed on reports */
  patterns: string[];
  /** multiply the printed value by this to get the canonical unit */
  toCanonical: number;
}

export interface Analyte {
  id: string;
  name: string;
  panel: Panel;
  aliases: string[];
  canonicalUnit: string;
  units: UnitDef[];
  /** physically plausible range in canonical units; outside = extraction error */
  plausible: [number, number];
  tier: 2 | 3;
  plain: string;
  /** count-type analytes whose unit is sometimes missing; used to infer unit by magnitude */
  magnitudeHints?: { max: number; toCanonical: number; label: string }[];
}

const COUNT_UNITS: UnitDef[] = [
  { patterns: ['lakhs/cumm', 'lakh/cumm', 'lakhs/mm3', 'lakh/mm3', 'lakhs/ul', 'lakh/µl', 'lakhs/µl', 'lakhs', 'lakh'], toCanonical: 100000 },
  { patterns: ['x10^9/l', '10^9/l', 'x10*9/l', '10*9/l', 'x 10^9/l', '×10⁹/l', 'x10⁹/l', '10⁹/l', 'g/l (count)'], toCanonical: 1000 },
  { patterns: ['x10^3/ul', '10^3/ul', 'x10^3/µl', '10^3/µl', '10³/µl', '×10³/µl', 'thou/mm3', 'thou/ul', 'k/ul', 'k/µl', '10^3/cumm', 'x10^3/cumm', '/nl'], toCanonical: 1000 },
  { patterns: ['cells/cumm', 'cells/mm3', 'cells/ul', 'cells/µl', '/cumm', '/mm3', '/ul', '/µl', 'cumm'], toCanonical: 1 },
];

export const ANALYTES: Analyte[] = [
  // ---------- CBC ----------
  {
    id: 'hb', name: 'Haemoglobin', panel: 'CBC', tier: 2,
    aliases: ['haemoglobin', 'hemoglobin', 'hb', 'hgb', 'haemoglobin (hb)', 'hemoglobin (hb)'],
    canonicalUnit: 'g/dL',
    units: [{ patterns: ['g/dl', 'gm/dl', 'gms/dl', 'gm%', 'g%'], toCanonical: 1 }, { patterns: ['g/l'], toCanonical: 0.1 }],
    plausible: [2, 25],
    plain: 'Carries oxygen in your blood. Low levels (anaemia) cause tiredness and breathlessness.',
  },
  {
    id: 'wbc', name: 'White blood cells (WBC / TLC)', panel: 'CBC', tier: 2,
    aliases: ['total leucocyte count', 'total leukocyte count', 'tlc', 'total wbc count', 'wbc count', 'wbc', 'white blood cell count', 'white blood cells', 'leucocyte count', 'leukocyte count', 'total count', 'total white cell count', 'white cell count', 'wcc', 'white cells'],
    canonicalUnit: 'cells/µL', units: COUNT_UNITS, plausible: [50, 500000],
    magnitudeHints: [{ max: 300, toCanonical: 1000, label: '×10³/µL' }, { max: 1e9, toCanonical: 1, label: 'cells/µL' }],
    plain: 'Your infection-fighting cells. Chemo often lowers them for a while after each cycle.',
  },
  {
    id: 'anc', name: 'Neutrophils (absolute count, ANC)', panel: 'CBC', tier: 2,
    aliases: ['absolute neutrophil count', 'absolute neutrophils', 'neutrophils absolute', 'neutrophils (absolute)', 'anc', 'abs neutrophils', 'neutrophil absolute count', 'neutrophils abs'],
    canonicalUnit: 'cells/µL', units: COUNT_UNITS, plausible: [0, 300000],
    magnitudeHints: [{ max: 100, toCanonical: 1000, label: '×10³/µL' }, { max: 1e9, toCanonical: 1, label: 'cells/µL' }],
    plain: 'The white cells that fight bacteria. When this is very low, even a mild fever can become serious quickly.',
  },
  {
    id: 'neut_pct', name: 'Neutrophils (%)', panel: 'CBC', tier: 2,
    aliases: ['neutrophils', 'neutrophil', 'polymorphs', 'segmented neutrophils', 'neutrophils %', 'neutrophil %'],
    canonicalUnit: '%', units: [{ patterns: ['%'], toCanonical: 1 }], plausible: [0, 100],
    plain: 'Share of white cells that are neutrophils. Used with WBC to work out the absolute neutrophil count.',
  },
  {
    id: 'lymph_pct', name: 'Lymphocytes (%)', panel: 'CBC', tier: 2,
    aliases: ['lymphocytes', 'lymphocyte'],
    canonicalUnit: '%', units: [{ patterns: ['%'], toCanonical: 1 }], plausible: [0, 100],
    plain: 'Share of white cells that are lymphocytes, which fight viruses.',
  },
  {
    id: 'plt', name: 'Platelets', panel: 'CBC', tier: 2,
    aliases: ['platelet count', 'platelets', 'plt', 'platelet', 'thrombocyte count'],
    canonicalUnit: 'cells/µL', units: COUNT_UNITS, plausible: [1000, 2000000],
    magnitudeHints: [{ max: 20, toCanonical: 100000, label: 'lakhs/cumm' }, { max: 2000, toCanonical: 1000, label: '×10³/µL' }, { max: 1e9, toCanonical: 1, label: 'cells/µL' }],
    plain: 'Help your blood clot. Low platelets mean easier bruising and bleeding.',
  },
  // ---------- LFT ----------
  {
    id: 'bili_total', name: 'Bilirubin (total)', panel: 'LFT', tier: 2,
    aliases: ['bilirubin total', 'total bilirubin', 'bilirubin - total', 'bilirubin (total)', 's. bilirubin total', 'serum bilirubin total', 't. bilirubin', 'tbil', 'bilirubin'],
    canonicalUnit: 'mg/dL',
    units: [{ patterns: ['mg/dl', 'mg%'], toCanonical: 1 }, { patterns: ['µmol/l', 'umol/l', 'micromol/l'], toCanonical: 1 / 17.1 }],
    plausible: [0, 50],
    plain: 'A yellow pigment cleared by the liver. High levels can mean the liver is under strain.',
  },
  {
    id: 'alt', name: 'ALT (SGPT)', panel: 'LFT', tier: 2,
    aliases: ['sgpt', 'alt', 'alt (sgpt)', 'sgpt (alt)', 'alanine aminotransferase', 'alanine transaminase', 's.g.p.t'],
    canonicalUnit: 'U/L', units: [{ patterns: ['u/l', 'iu/l', 'units/l', 'u/litre'], toCanonical: 1 }], plausible: [0, 10000],
    plain: 'A liver enzyme. It rises when liver cells are irritated, which some chemo medicines can cause.',
  },
  {
    id: 'ast', name: 'AST (SGOT)', panel: 'LFT', tier: 2,
    aliases: ['sgot', 'ast', 'ast (sgot)', 'sgot (ast)', 'aspartate aminotransferase', 'aspartate transaminase', 's.g.o.t'],
    canonicalUnit: 'U/L', units: [{ patterns: ['u/l', 'iu/l', 'units/l'], toCanonical: 1 }], plausible: [0, 10000],
    plain: 'Another liver enzyme, read together with ALT.',
  },
  {
    id: 'alp', name: 'Alkaline phosphatase (ALP)', panel: 'LFT', tier: 2,
    aliases: ['alkaline phosphatase', 'alp', 's. alkaline phosphatase'],
    canonicalUnit: 'U/L', units: [{ patterns: ['u/l', 'iu/l', 'units/l'], toCanonical: 1 }], plausible: [0, 5000],
    plain: 'An enzyme from the liver and bones.',
  },
  {
    id: 'albumin', name: 'Albumin', panel: 'LFT', tier: 2,
    aliases: ['albumin', 's. albumin', 'serum albumin'],
    canonicalUnit: 'g/dL', units: [{ patterns: ['g/dl', 'gm/dl'], toCanonical: 1 }, { patterns: ['g/l'], toCanonical: 0.1 }], plausible: [0.5, 7],
    plain: 'A protein made by the liver; also reflects nutrition.',
  },
  // ---------- KFT ----------
  {
    id: 'creat', name: 'Creatinine', panel: 'KFT', tier: 2,
    aliases: ['creatinine', 's. creatinine', 'serum creatinine', 'creatinine, serum'],
    canonicalUnit: 'mg/dL',
    units: [{ patterns: ['mg/dl', 'mg%'], toCanonical: 1 }, { patterns: ['µmol/l', 'umol/l', 'micromol/l'], toCanonical: 1 / 88.4 }],
    plausible: [0.1, 25],
    plain: 'A waste product cleared by the kidneys. Rising levels can mean the kidneys are struggling.',
  },
  {
    id: 'urea', name: 'Urea', panel: 'KFT', tier: 2,
    aliases: ['blood urea', 'urea', 's. urea', 'serum urea'],
    canonicalUnit: 'mg/dL',
    units: [{ patterns: ['mg/dl', 'mg%'], toCanonical: 1 }, { patterns: ['mmol/l'], toCanonical: 6.006 }],
    plausible: [1, 500],
    plain: 'Another waste product cleared by the kidneys; also rises with dehydration.',
  },
  {
    id: 'egfr', name: 'eGFR', panel: 'KFT', tier: 2,
    aliases: ['egfr', 'estimated gfr', 'e-gfr'],
    canonicalUnit: 'mL/min/1.73m²', units: [{ patterns: ['ml/min/1.73', 'ml/min'], toCanonical: 1 }], plausible: [1, 200],
    plain: 'An estimate of how well the kidneys filter blood. Some chemo doses depend on it.',
  },
  // ---------- Electrolytes ----------
  {
    id: 'na', name: 'Sodium', panel: 'ELECTROLYTES', tier: 2,
    aliases: ['sodium', 'na+', 's. sodium', 'serum sodium', 'na'],
    canonicalUnit: 'mmol/L', units: [{ patterns: ['mmol/l', 'meq/l'], toCanonical: 1 }], plausible: [90, 200],
    plain: 'A salt that keeps body fluids balanced. Vomiting or diarrhoea can change it.',
  },
  {
    id: 'k', name: 'Potassium', panel: 'ELECTROLYTES', tier: 2,
    aliases: ['potassium', 'k+', 's. potassium', 'serum potassium'],
    canonicalUnit: 'mmol/L', units: [{ patterns: ['mmol/l', 'meq/l'], toCanonical: 1 }], plausible: [1, 10],
    plain: 'A salt important for heart and muscle rhythm.',
  },
  {
    id: 'mg', name: 'Magnesium', panel: 'ELECTROLYTES', tier: 2,
    aliases: ['magnesium', 's. magnesium', 'serum magnesium'],
    canonicalUnit: 'mg/dL', units: [{ patterns: ['mg/dl'], toCanonical: 1 }, { patterns: ['mmol/l'], toCanonical: 2.43 }, { patterns: ['meq/l'], toCanonical: 1.215 }], plausible: [0.3, 8],
    plain: 'A mineral that some chemo medicines (like cisplatin) can wash out through the kidneys.',
  },
  {
    id: 'ca', name: 'Calcium', panel: 'ELECTROLYTES', tier: 2,
    aliases: ['calcium', 's. calcium', 'serum calcium', 'calcium total', 'total calcium'],
    canonicalUnit: 'mg/dL', units: [{ patterns: ['mg/dl'], toCanonical: 1 }, { patterns: ['mmol/l'], toCanonical: 4.008 }], plausible: [3, 20],
    plain: 'A mineral for bones, nerves and muscles.',
  },
  // ---------- Other ----------
  {
    id: 'glucose', name: 'Glucose', panel: 'OTHER', tier: 2,
    aliases: ['glucose fasting', 'fasting blood sugar', 'fbs', 'glucose random', 'random blood sugar', 'rbs', 'blood glucose', 'glucose'],
    canonicalUnit: 'mg/dL', units: [{ patterns: ['mg/dl'], toCanonical: 1 }, { patterns: ['mmol/l'], toCanonical: 18 }], plausible: [10, 1500],
    plain: 'Blood sugar. Steroids given with chemo can raise it.',
  },
  {
    id: 'tsh', name: 'TSH', panel: 'OTHER', tier: 2,
    aliases: ['tsh', 'thyroid stimulating hormone', 'tsh - ultrasensitive', 'tsh ultrasensitive'],
    canonicalUnit: 'µIU/mL', units: [{ patterns: ['µiu/ml', 'uiu/ml', 'miu/l', 'mu/l', 'μiu/ml'], toCanonical: 1 }], plausible: [0, 200],
    plain: 'Thyroid control hormone. Immunotherapy can affect the thyroid.',
  },
  // ---------- Tier 3: tumour markers (trend only, never alarm) ----------
  ...([
    ['cea', 'CEA', ['cea', 'carcinoembryonic antigen'], 'ng/mL', ['ng/ml', 'µg/l', 'ug/l']],
    ['ca125', 'CA-125', ['ca-125', 'ca 125', 'ca125'], 'U/mL', ['u/ml']],
    ['ca199', 'CA 19-9', ['ca 19-9', 'ca19-9', 'ca 19.9'], 'U/mL', ['u/ml']],
    ['psa', 'PSA', ['psa', 'psa total', 'total psa', 'prostate specific antigen'], 'ng/mL', ['ng/ml']],
    ['afp', 'AFP', ['afp', 'alpha fetoprotein', 'alpha-fetoprotein'], 'ng/mL', ['ng/ml', 'iu/ml']],
  ] as const).map(([id, name, aliases, unit, pats]): Analyte => ({
    id, name, panel: 'TUMOUR_MARKER', tier: 3, aliases: [...aliases], canonicalUnit: unit,
    units: [{ patterns: [...pats], toCanonical: 1 }], plausible: [0, 1e6],
    plain: 'A tumour marker. Its trend over time is something to discuss with your oncologist; a single value on its own says little.',
  })),
];

export const BY_ID: Record<string, Analyte> = Object.fromEntries(ANALYTES.map(a => [a.id, a]));

/** All aliases sorted longest first so "absolute neutrophil count" wins over "neutrophil". */
export const ALIAS_INDEX: { alias: string; id: string }[] = ANALYTES
  .flatMap(a => a.aliases.map(alias => ({ alias: alias.toLowerCase(), id: a.id })))
  .sort((x, y) => y.alias.length - x.alias.length);

export function matchUnit(analyte: Analyte, unitText: string): UnitDef | undefined {
  const u = unitText.toLowerCase().replace(/\s+/g, '').replace('μ', 'µ');
  if (!u) return undefined;
  // longest pattern first
  const all = analyte.units.flatMap(d => d.patterns.map(p => ({ p: p.replace(/\s+/g, '').replace('μ', 'µ'), d })))
    .sort((a, b) => b.p.length - a.p.length);
  return all.find(x => u.includes(x.p))?.d;
}
