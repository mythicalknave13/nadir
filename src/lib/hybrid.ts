// Hybrid inference router. Every model call goes through here:
// 1. the privacy policy picks the inference mode for this kind of data (policy.ts),
// 2. if the request could reach the cloud, a leak gate re-scans it and blocks it on any identifier,
// 3. the result records where it actually ran (inferenceSource) and how many bytes left the device.
import { getGenerativeModel, InferenceMode, type GenerativeModel } from 'firebase/ai';
import { ai } from './firebase';
import { findIdentifiers, type RedactedText } from './redact';
import { decide, getPrefs, type NanoStatus, type PolicyTask } from './policy';

export type Task = PolicyTask;
export type { NanoStatus };
export type UiLang = 'en' | 'ml' | 'hi';

export interface RouteEntry {
  id: number;
  at: Date;
  task: Task;
  inputChars: number;
  lang: UiLang;
  nano: NanoStatus;
  mode: InferenceMode;
  reason: string;
  ranOn: 'on_device' | 'in_cloud' | 'error' | 'pending' | 'blocked';
  ms?: number;
  redactions: number;
  /** bytes of request text that left the device (0 when it ran on device or was blocked) */
  bytesToCloud: number;
  /** exactly what the cloud received, shown in the privacy ledger (kept in memory only) */
  sentToCloud?: string;
}

export class BlockedError extends Error { constructor(msg: string) { super(msg); this.name = 'BlockedError'; } }

let cloudModel = 'gemini-3.5-flash-lite';
export const setCloudModel = (m: string) => { cloudModel = m || cloudModel; };

// Strings known on this device that must never be sent (patient name etc.)
let secrets: string[] = [];
export const setSecrets = (s: (string | undefined)[]) => { secrets = s.filter((x): x is string => !!x && x.trim().length >= 3); };

// ---- live log for the UI ----
const log: RouteEntry[] = [];
const listeners = new Set<() => void>();
export const routeLog = () => log;
export const onRouteLog = (f: () => void) => { listeners.add(f); return () => listeners.delete(f); };
const emit = () => listeners.forEach(f => f());
export const bytesSentThisSession = () => log.reduce((n, e) => n + e.bytesToCloud, 0);

// ---- on-device availability ----
type LM = { availability: (o?: object) => Promise<string> };
export async function nanoStatus(): Promise<NanoStatus> {
  const LMg = (globalThis as unknown as { LanguageModel?: LM }).LanguageModel;
  if (!LMg) return 'unsupported';
  try {
    const s = await LMg.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });
    return (['available', 'downloadable', 'downloading', 'unavailable'].includes(s) ? s : 'unavailable') as NanoStatus;
  } catch { return 'unavailable'; }
}

function model(mode: InferenceMode, opts: { json?: boolean; schema?: object; system?: string }): GenerativeModel {
  return getGenerativeModel(ai, {
    mode,
    inCloudParams: {
      model: cloudModel,
      systemInstruction: opts.system,
      generationConfig: opts.json ? { responseMimeType: 'application/json', temperature: 0 } : { temperature: 0.3 },
    },
    onDeviceParams: {
      // The on-device model gets the same instructions as the cloud model (as a system prompt),
      // otherwise Nano ignores the format and length rules and writes long, unguarded answers.
      createOptions: {
        temperature: opts.json ? 0 : 0.3, topK: 1,
        expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }],
        ...(opts.system ? { initialPrompts: [{ role: 'system', content: opts.system }] } : {}),
      } as never,
      promptOptions: opts.schema ? { responseConstraint: opts.schema } : undefined,
    },
  });
}

const utf8 = (s: string) => new TextEncoder().encode(s).length;

let seq = 0;
export async function runHybrid(task: Task, prompt: RedactedText, o: { lang: UiLang; consentOnce?: boolean; json?: boolean; schema?: object; system?: string; redactions?: number; image?: { mimeType: string; data: string } }) {
  const nano = await nanoStatus();
  const p = getPrefs();
  // consentOnce: the user agreed to send this one item (for example a scanned report) to the cloud
  const d = decide(task, prompt, o.lang, nano, o.consentOnce && !p.neverCloud ? { ...p, cloudConsent: true } : p);
  const entry: RouteEntry = { id: ++seq, at: new Date(), task, inputChars: prompt.length, lang: o.lang, nano, mode: d.mode, reason: d.reason, ranOn: 'pending', redactions: o.redactions ?? 0, bytesToCloud: 0 };
  log.unshift(entry);

  if (d.blocked) {
    entry.ranOn = 'blocked'; entry.reason = d.blocked; emit();
    throw new BlockedError(d.blocked);
  }
  // Leak gate: anything that might go to the cloud is re-checked for identifiers first.
  if (d.mode !== InferenceMode.ONLY_ON_DEVICE) {
    const hits = findIdentifiers(`${prompt}\n${o.system ?? ''}`, secrets);
    if (hits.length) {
      entry.ranOn = 'blocked';
      entry.reason = `Leak gate stopped this request: it still contained ${hits.join(', ')}. Nothing was sent.`;
      emit();
      throw new BlockedError(entry.reason);
    }
  }
  emit();
  const t0 = performance.now();
  try {
    const m = model(d.mode, o);
    const parts = o.image ? [prompt, { inlineData: o.image }] : prompt;
    const res = await m.generateContent(parts as never);
    // Trust the SDK's inferenceSource. If it is missing, ONLY_ON_DEVICE cannot have used the cloud;
    // for any other mode we assume the cloud (the conservative choice for the ledger).
    entry.ranOn = res.response.inferenceSource ?? (d.mode === InferenceMode.ONLY_ON_DEVICE ? 'on_device' : 'in_cloud');
    if (entry.ranOn === 'in_cloud') {
      entry.sentToCloud = prompt;
      entry.bytesToCloud = utf8(prompt) + utf8(o.system ?? '') + (o.image ? Math.round(o.image.data.length * 0.75) : 0);
    }
    entry.ms = Math.round(performance.now() - t0); emit();
    return { text: res.response.text(), entry };
  } catch (e) {
    entry.ranOn = 'error'; entry.ms = Math.round(performance.now() - t0);
    entry.reason += ` Error: ${(e as Error).message}`; emit();
    throw e;
  }
}

/** Must be called from a user click: starts the on-device model download if needed. */
export async function warmUpDeviceModel(onProgress?: (p: number) => void) {
  const m = model(InferenceMode.ONLY_ON_DEVICE, {});
  await m.initializeDeviceModel?.(onProgress);
}
