import type { Panel } from './dictionary';

// Organ-risk and monitoring notes for common chemotherapy/targeted medicines.
// Each entry summarises what the medicine's prescribing information recommends monitoring.
// IMPORTANT: this table must be reviewed against current official labels (DailyMed / CDSCO / EMC)
// before real-world use. It is delivered via Remote Config so it can be corrected without an app update.

export interface DrugInfo {
  id: string;
  names: string[];
  monitor: Panel[];
  organs: ('blood counts' | 'liver' | 'kidneys' | 'thyroid' | 'heart' | 'electrolytes')[];
  note: string;
}

export const DRUGS: DrugInfo[] = [
  { id: 'cisplatin', names: ['cisplatin'], monitor: ['CBC', 'KFT', 'ELECTROLYTES'], organs: ['kidneys', 'electrolytes', 'blood counts'], note: 'Can affect the kidneys and lower magnesium and potassium.' },
  { id: 'carboplatin', names: ['carboplatin'], monitor: ['CBC', 'KFT'], organs: ['blood counts', 'kidneys'], note: 'Lowers blood counts; the dose is usually based on kidney function.' },
  { id: 'oxaliplatin', names: ['oxaliplatin'], monitor: ['CBC', 'KFT'], organs: ['blood counts', 'kidneys'], note: 'Lowers blood counts; kidney function matters for dosing.' },
  { id: 'methotrexate', names: ['methotrexate', 'mtx'], monitor: ['CBC', 'LFT', 'KFT', 'ELECTROLYTES'], organs: ['blood counts', 'liver', 'kidneys'], note: 'Can affect the liver, kidneys and blood counts.' },
  { id: 'capecitabine', names: ['capecitabine', 'xeloda'], monitor: ['CBC', 'LFT', 'KFT'], organs: ['blood counts', 'liver', 'kidneys'], note: 'Kidney function affects the dose; liver tests are also checked.' },
  { id: 'fluorouracil', names: ['fluorouracil', '5-fu', '5fu', '5 fu'], monitor: ['CBC'], organs: ['blood counts'], note: 'Lowers blood counts.' },
  { id: 'doxorubicin', names: ['doxorubicin', 'adriamycin'], monitor: ['CBC', 'LFT'], organs: ['blood counts', 'liver', 'heart'], note: 'Lowers blood counts; liver function (bilirubin) affects the dose; heart checks are also done.' },
  { id: 'paclitaxel', names: ['paclitaxel', 'taxol'], monitor: ['CBC', 'LFT'], organs: ['blood counts', 'liver'], note: 'Lowers blood counts; liver function affects the dose.' },
  { id: 'docetaxel', names: ['docetaxel', 'taxotere'], monitor: ['CBC', 'LFT'], organs: ['blood counts', 'liver'], note: 'Lowers blood counts; liver tests are needed before each dose.' },
  { id: 'gemcitabine', names: ['gemcitabine', 'gemzar'], monitor: ['CBC', 'LFT', 'KFT'], organs: ['blood counts', 'liver', 'kidneys'], note: 'Lowers blood counts; liver and kidney tests are recommended.' },
  { id: 'irinotecan', names: ['irinotecan', 'camptosar'], monitor: ['CBC', 'LFT'], organs: ['blood counts', 'liver'], note: 'Lowers blood counts; bilirubin affects safety.' },
  { id: 'cyclophosphamide', names: ['cyclophosphamide', 'endoxan', 'cytoxan'], monitor: ['CBC', 'KFT'], organs: ['blood counts', 'kidneys'], note: 'Lowers blood counts; can irritate the bladder.' },
  { id: 'etoposide', names: ['etoposide'], monitor: ['CBC', 'KFT'], organs: ['blood counts', 'kidneys'], note: 'Lowers blood counts; the dose depends on kidney function.' },
  { id: 'imatinib', names: ['imatinib', 'gleevec', 'glivec'], monitor: ['CBC', 'LFT', 'KFT'], organs: ['blood counts', 'liver', 'kidneys'], note: 'Blood counts are checked weekly at first, then less often; liver tests monthly.' },
  { id: 'pembrolizumab', names: ['pembrolizumab', 'keytruda'], monitor: ['LFT', 'KFT', 'OTHER'], organs: ['liver', 'kidneys', 'thyroid'], note: 'Immunotherapy can inflame the liver, kidneys or thyroid; these are checked at the start and periodically.' },
  { id: 'nivolumab', names: ['nivolumab', 'opdivo'], monitor: ['LFT', 'KFT', 'OTHER'], organs: ['liver', 'kidneys', 'thyroid'], note: 'Immunotherapy can inflame the liver, kidneys or thyroid.' },
];

export const PANEL_LABEL: Record<Panel, string> = {
  CBC: 'Complete blood count (CBC)',
  LFT: 'Liver function test (LFT)',
  KFT: 'Kidney function test (KFT / RFT)',
  ELECTROLYTES: 'Electrolytes (sodium, potassium, magnesium)',
  OTHER: 'Thyroid test (TSH)',
  TUMOUR_MARKER: 'Tumour markers',
};

export function findDrug(name: string): DrugInfo | undefined {
  const n = name.trim().toLowerCase();
  return DRUGS.find(d => d.names.some(x => n === x || n.includes(x)));
}
