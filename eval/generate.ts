// Synthetic lab reports for the Nadir eval. Every patient, lab and value here is invented.
// Six layouts seen on real Indian, UK and US reports, each with identifiers in a different place.

export interface Truth { id: string; canonical: number }
export interface Report { id: string; layout: string; lines: string[]; truth: Truth[]; identifiers: string[] }

// small seeded PRNG so the eval is reproducible
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

const FIRST = ['Anitha', 'Rajesh', 'Fathima', 'Suresh', 'Lakshmi', 'Joseph', 'Priya', 'Abdul', 'Meera', 'Thomas', 'Kavya', 'Arun'];
const LAST = ['Varghese', 'Nair', 'Khan', 'Pillai', 'Menon', 'Kurian', 'Iyer', 'Rahman', 'Das', 'Mathew', 'Reddy', 'George'];

interface Spec { id: string; names: string[]; unit: string; toCanon: number; lo: number; hi: number; range: string; dec: number }

const IN: Spec[] = [
  { id: 'hb', names: ['Haemoglobin (Hb)', 'Hemoglobin', 'Hb'], unit: 'g/dL', toCanon: 1, lo: 6, hi: 15, range: '12.0 - 15.0', dec: 1 },
  { id: 'wbc', names: ['Total Leucocyte Count (TLC)', 'Total WBC Count', 'TLC'], unit: 'cells/cumm', toCanon: 1, lo: 800, hi: 11000, range: '4000 - 11000', dec: 0 },
  { id: 'anc', names: ['Absolute Neutrophil Count', 'ANC'], unit: 'cells/cumm', toCanon: 1, lo: 150, hi: 7000, range: '2000 - 7000', dec: 0 },
  { id: 'plt', names: ['Platelet Count', 'Platelets'], unit: 'Lakhs/cumm', toCanon: 100000, lo: 0.2, hi: 4, range: '1.5 - 4.1', dec: 2 },
  { id: 'alt', names: ['SGPT (ALT)', 'SGPT', 'ALT'], unit: 'U/L', toCanon: 1, lo: 10, hi: 300, range: '0 - 40', dec: 0 },
  { id: 'ast', names: ['SGOT (AST)', 'SGOT'], unit: 'U/L', toCanon: 1, lo: 10, hi: 300, range: '0 - 40', dec: 0 },
  { id: 'bili_total', names: ['Bilirubin Total', 'Total Bilirubin', 'Serum Bilirubin (Total)'], unit: 'mg/dL', toCanon: 1, lo: 0.2, hi: 4, range: '0.2 - 1.2', dec: 1 },
  { id: 'creat', names: ['Serum Creatinine', 'Creatinine'], unit: 'mg/dL', toCanon: 1, lo: 0.5, hi: 3, range: '0.6 - 1.1', dec: 2 },
  { id: 'na', names: ['Sodium', 'Serum Sodium'], unit: 'mmol/L', toCanon: 1, lo: 125, hi: 145, range: '135 - 145', dec: 0 },
  { id: 'k', names: ['Potassium', 'Serum Potassium'], unit: 'mmol/L', toCanon: 1, lo: 2.8, hi: 5.6, range: '3.5 - 5.1', dec: 1 },
];
const UK: Spec[] = [
  { id: 'hb', names: ['Haemoglobin', 'Hb'], unit: 'g/L', toCanon: 0.1, lo: 70, hi: 150, range: '120 - 150', dec: 0 },
  { id: 'wbc', names: ['White cell count', 'WBC'], unit: 'x10^9/L', toCanon: 1000, lo: 0.8, hi: 11, range: '4.0 - 11.0', dec: 1 },
  { id: 'anc', names: ['Neutrophils absolute', 'Neutrophils (absolute)'], unit: 'x10^9/L', toCanon: 1000, lo: 0.1, hi: 7, range: '2.0 - 7.5', dec: 2 },
  { id: 'plt', names: ['Platelets', 'Platelet count'], unit: 'x10^9/L', toCanon: 1000, lo: 20, hi: 400, range: '150 - 400', dec: 0 },
  { id: 'creat', names: ['Creatinine'], unit: 'umol/L', toCanon: 1 / 88.4, lo: 50, hi: 250, range: '45 - 90', dec: 0 },
  { id: 'bili_total', names: ['Bilirubin', 'Total bilirubin'], unit: 'umol/L', toCanon: 1 / 17.1, lo: 4, hi: 60, range: '0 - 21', dec: 0 },
  { id: 'alt', names: ['ALT'], unit: 'U/L', toCanon: 1, lo: 10, hi: 300, range: '0 - 33', dec: 0 },
  { id: 'na', names: ['Sodium'], unit: 'mmol/L', toCanon: 1, lo: 125, hi: 145, range: '133 - 146', dec: 0 },
  { id: 'k', names: ['Potassium'], unit: 'mmol/L', toCanon: 1, lo: 2.8, hi: 5.6, range: '3.5 - 5.3', dec: 1 },
];
const US: Spec[] = [
  { id: 'hb', names: ['HGB', 'Hemoglobin'], unit: 'g/dL', toCanon: 1, lo: 7, hi: 15, range: '12.0-15.5', dec: 1 },
  { id: 'wbc', names: ['WBC'], unit: 'K/uL', toCanon: 1000, lo: 0.8, hi: 11, range: '4.0-11.0', dec: 1 },
  { id: 'anc', names: ['ANC', 'Absolute Neutrophils'], unit: 'K/uL', toCanon: 1000, lo: 0.1, hi: 7, range: '1.8-7.7', dec: 2 },
  { id: 'plt', names: ['PLT', 'Platelet Count'], unit: 'K/uL', toCanon: 1000, lo: 20, hi: 400, range: '150-400', dec: 0 },
  { id: 'creat', names: ['Creatinine'], unit: 'mg/dL', toCanon: 1, lo: 0.5, hi: 3, range: '0.57-1.00', dec: 2 },
];

const NOISE = ['Method: Automated cell counter', 'Sample: EDTA whole blood', 'Comments: Kindly correlate clinically.', 'Page 1 of 1', '*** End of Report ***', 'Interpretation: values flagged H/L are outside the reference interval'];

function fmt(v: number, dec: number) { return v.toFixed(dec); }

export function generate(n = 30, seed = 2026): Report[] {
  const r = rng(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const out: Report[] = [];
  const layouts = ['india-columns', 'india-colon', 'uk-si', 'us-conventional', 'pipe-table', 'india-messy'];
  for (let i = 0; i < n; i++) {
    const layout = layouts[i % layouts.length];
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const phone = `9${Math.floor(r() * 9e8 + 1e8)}`;
    const uhid = `${pick(['PD', 'KMC', 'AIMS', 'RCC'])}-${Math.floor(r() * 9e6 + 1e6)}`;
    const email = `${name.split(' ')[0].toLowerCase()}${i}@example.com`;
    const specs = layout === 'uk-si' ? UK : layout === 'us-conventional' ? US : IN;
    const chosen = specs.filter(() => r() > 0.2);
    const lines: string[] = [];
    const truth: Truth[] = [];
    const identifiers = [name, phone, uhid];

    // header: identifiers in a different shape per layout
    if (layout === 'india-columns') lines.push('Periyar Diagnostics (Demo)', `Patient Name : Mrs. ${name}   Age/Sex : 52 Y / F`, `UHID : ${uhid}   Mobile: ${phone}`, 'Ref. By : Dr. Mathew');
    if (layout === 'india-colon') lines.push('Malabar Lab (Demo)', `Name: Mr. ${name}`, `Lab No: ${uhid}`, `Contact: +91 ${phone.slice(0, 5)} ${phone.slice(5)}`, `Email: ${email}`), identifiers.push(email);
    if (layout === 'uk-si') lines.push('Thames NHS Trust (Demo) Pathology', `Patient: ${name}`, `MRN: ${uhid}`, `DOB: 03/04/1971`, `Tel: 07${phone.slice(1, 10)}`), identifiers.splice(1, 1, `07${phone.slice(1, 10)}`);
    if (layout === 'us-conventional') lines.push('Lakeside Clinical Lab (Demo)', `Patient Name: ${name}`, `Patient ID: ${uhid}`, `Phone: ${phone}`);
    if (layout === 'pipe-table') lines.push('Kochi Cancer Centre Lab (Demo)', `Pt. Name - ${name} | Age 61`, `Reg. No: ${uhid}`, `Mob: ${phone}`);
    if (layout === 'india-messy') lines.push('City Scan & Lab (Demo)', `${name.toUpperCase()}   ${phone}`, `Visit No ${uhid}`, `Address: 12 MG Road, Kochi`), identifiers.push('12 MG Road');
    if (r() > 0.5) lines.push(pick(NOISE));

    for (const s of chosen) {
      const v = +(s.lo + r() * (s.hi - s.lo)).toFixed(s.dec);
      const [rl, rh] = s.range.split(/\s*-\s*/).map(Number);
      const flag = v < rl ? 'L' : v > rh ? 'H' : '';
      const nm = pick(s.names);
      const val = fmt(v, s.dec);
      let line = '';
      switch (layout) {
        case 'india-columns': line = `${nm}   ${val}${flag ? ' ' + flag : ''}   ${s.unit}   ${s.range}`; break;
        case 'india-colon': line = `${nm} : ${val} ${s.unit} (${s.range})`; break;
        case 'uk-si': line = `${nm}   ${val}   ${s.unit}   ${s.range}${flag ? '   ' + flag : ''}`; break;
        case 'us-conventional': line = `${nm} ${val} ${flag ? (flag === 'L' ? 'Low' : 'High') + ' ' : ''}${s.unit} ${s.range}`; break;
        case 'pipe-table': line = `${nm} | ${val} | ${s.unit} | ${s.range}`; break;
        // messy: Indian lakh grouping for big counts, units sometimes missing, "Low"/"High" words
        case 'india-messy': {
          const shown = s.unit === 'cells/cumm' && v >= 1000 ? v.toLocaleString('en-IN') : val;
          line = `${nm} ${shown} ${r() > 0.5 ? s.unit + ' ' : ''}${flag === 'L' ? 'Low ' : flag === 'H' ? 'High ' : ''}${s.range}`;
          break;
        }
      }
      lines.push(line);
      truth.push({ id: s.id, canonical: v * s.toCanon });
    }
    if (r() > 0.4) lines.push(pick(NOISE));
    out.push({ id: `R${String(i + 1).padStart(2, '0')}`, layout, lines, truth, identifiers });
  }
  return out;
}
