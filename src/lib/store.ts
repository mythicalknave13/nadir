// All health data stays in this browser (IndexedDB). Only minimal alert events go to Firestore.
import { openDB, type IDBPDatabase } from 'idb';
import type { TreatmentPlan } from './calendar';
import type { LabRow } from './parser';
import type { SymptomEntry } from './rules';

export interface StoredReport { id: string; addedAt: string; collectedOn: string; fileName: string; rows: LabRow[]; confirmed: boolean }
export interface CheckIn extends SymptomEntry { date: string; at: string; note?: string }
export interface Settings { lang: 'en' | 'ml' | 'hi'; role: 'patient' | 'caregiver'; circleCode?: string; patientName?: string; seenIntro?: boolean; teamName?: string; teamPhone?: string }

let dbp: Promise<IDBPDatabase> | null = null;
/** Judge mode (?judge) uses its own database so it never touches a real user's data. */
export const JUDGE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('judge');
const db = () => (dbp ??= openDB(JUDGE ? 'nadir-judge' : 'nadir', 1, {
  upgrade(d) {
    d.createObjectStore('kv');
    d.createObjectStore('reports', { keyPath: 'id' });
    d.createObjectStore('checkins', { keyPath: 'at' });
  },
}));

export const getPlan = async () => (await (await db()).get('kv', 'plan')) as TreatmentPlan | undefined;
export const savePlan = async (p: TreatmentPlan) => (await db()).put('kv', p, 'plan');
export const getSettings = async (): Promise<Settings> => ((await (await db()).get('kv', 'settings')) as Settings) ?? { lang: 'en', role: 'patient' };
export const saveSettings = async (s: Settings) => (await db()).put('kv', s, 'settings');
export const listReports = async () => ((await (await db()).getAll('reports')) as StoredReport[]).sort((a, b) => b.collectedOn.localeCompare(a.collectedOn));
export const saveReport = async (r: StoredReport) => (await db()).put('reports', r);
export const deleteReport = async (id: string) => (await db()).delete('reports', id);
export const listCheckins = async () => ((await (await db()).getAll('checkins')) as CheckIn[]).sort((a, b) => b.at.localeCompare(a.at));
export const saveCheckin = async (c: CheckIn) => (await db()).put('checkins', c);
export const getAcks = async () => ((await (await db()).get('kv', 'acks')) as Record<string, string>) ?? {};
export const saveAcks = async (a: Record<string, string>) => (await db()).put('kv', a, 'acks');
export async function wipeAll() { const d = await db(); await Promise.all(['kv', 'reports', 'checkins'].map(s => d.clear(s))); }

export interface Dump { plan?: TreatmentPlan; settings?: Settings; acks?: Record<string, string>; reports: StoredReport[]; checkins: CheckIn[] }
export async function dumpAll(): Promise<Dump> {
  const d = await db();
  return { plan: await d.get('kv', 'plan'), settings: await d.get('kv', 'settings'), acks: await d.get('kv', 'acks'), reports: await d.getAll('reports'), checkins: await d.getAll('checkins') };
}
export async function restoreAll(x: Dump) {
  await wipeAll();
  const d = await db();
  if (x.plan) await d.put('kv', x.plan, 'plan');
  if (x.settings) await d.put('kv', { ...x.settings, circleCode: x.settings.circleCode }, 'settings');
  if (x.acks) await d.put('kv', x.acks, 'acks');
  for (const r of x.reports ?? []) await d.put('reports', r);
  for (const c of x.checkins ?? []) await d.put('checkins', c);
}

/** Ask the browser not to clear Nadir's data when space runs low. Returns whether storage is now permanent. */
export async function keepDataPermanently(): Promise<boolean | null> {
  const s = (globalThis.navigator as Navigator | undefined)?.storage;
  if (!s?.persist) return null;
  try { return (await s.persisted()) || (await s.persist()); } catch { return null; }
}
