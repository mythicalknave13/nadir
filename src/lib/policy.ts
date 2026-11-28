// Privacy policy: which inference mode each kind of data may use.
//
//   Tier        Data                                   Mode
//   health      report lines, results, symptoms        ONLY_ON_DEVICE unless the user allowed cloud
//                                                      (then PREFER_ON_DEVICE, identifiers removed and leak-checked)
//   general     "what is a neutrophil?" style          ONLY_IN_CLOUD, never contains the person's data
//
// "Never use cloud" (user setting) or the Remote Config kill switch `force_on_device` blocks every cloud path.
import { InferenceMode } from 'firebase/ai';

export type Tier = 'health' | 'general';
export type NanoStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported';
export type PolicyTask = 'extract' | 'explain' | 'summary' | 'symptoms' | 'scan' | 'learn';

export const TASK_TIER: Record<PolicyTask, Tier> = {
  extract: 'health', explain: 'health', summary: 'health', symptoms: 'health', scan: 'health', learn: 'general',
};

export interface PrivacyPrefs { cloudConsent: boolean; neverCloud: boolean }
const KEY = 'nadir-privacy';
let prefs: PrivacyPrefs = { cloudConsent: false, neverCloud: false };
let forceOnDevice = false;
try { const s = globalThis.localStorage?.getItem(KEY); if (s) prefs = { ...prefs, ...JSON.parse(s) }; } catch { /* no storage */ }

const subs = new Set<() => void>();
export const getPrefs = () => prefs;
export const isForcedOnDevice = () => forceOnDevice;
export const onPrefs = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function setPrefs(p: Partial<PrivacyPrefs>) {
  prefs = { ...prefs, ...p };
  if (prefs.neverCloud) prefs.cloudConsent = false;
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs)); } catch { /* no storage */ }
  subs.forEach(f => f());
}
export function setForceOnDevice(v: boolean) { forceOnDevice = v; subs.forEach(f => f()); }

export interface Decision { mode: InferenceMode; reason: string; blocked?: string }

const NON_LATIN = /[ऀ-ॿഀ-ൿ஀-௿ఀ-౿ಀ-೿]/;
const ON_DEVICE_CHAR_BUDGET = 6000;

export function decide(task: PolicyTask, text: string, lang: 'en' | 'ml' | 'hi', nano: NanoStatus, p: PrivacyPrefs = prefs, forced = forceOnDevice): Decision {
  const cloudOff = p.neverCloud || forced;
  const offWhy = forced ? 'Cloud AI is switched off for everyone right now (remote kill switch).' : 'You chose "Never use cloud AI".';

  if (TASK_TIER[task] === 'general') {
    if (cloudOff) return { mode: InferenceMode.ONLY_IN_CLOUD, reason: offWhy, blocked: offWhy };
    return { mode: InferenceMode.ONLY_IN_CLOUD, reason: 'General medical education only. No personal data is in this request, so the larger cloud model answers it.' };
  }

  // Health data
  const needsCloud = lang !== 'en' ? `${lang === 'ml' ? 'Malayalam' : 'Hindi'} output needs the cloud model.`
    : NON_LATIN.test(text) ? 'The text has an Indian-language script the on-device model cannot read.'
    : task === 'scan' ? 'Scanned images are read by the cloud model.'
    : task === 'summary' || text.length > ON_DEVICE_CHAR_BUDGET ? 'This is too long for the on-device model.'
    : null;
  const deviceReady = nano === 'available';

  if (cloudOff || !p.cloudConsent) {
    const base = cloudOff ? offWhy : 'Your health data stays on this device unless you allow cloud AI.';
    if (needsCloud) return { mode: InferenceMode.ONLY_ON_DEVICE, reason: base, blocked: `${needsCloud} ${base}` };
    if (!deviceReady) return { mode: InferenceMode.ONLY_ON_DEVICE, reason: base, blocked: `The on-device model is not ready on this device. ${base}` };
    return { mode: InferenceMode.ONLY_ON_DEVICE, reason: 'Health data: runs only on this device.' };
  }
  if (needsCloud) return { mode: InferenceMode.ONLY_IN_CLOUD, reason: `${needsCloud} You allowed cloud AI; personal details are removed and leak-checked first.` };
  if (deviceReady) return { mode: InferenceMode.PREFER_ON_DEVICE, reason: 'Short English task and the on-device model is ready: runs privately on this device.' };
  return { mode: InferenceMode.PREFER_ON_DEVICE, reason: 'No on-device model here, so the cloud is used (you allowed it). Personal details are removed and leak-checked first.' };
}
