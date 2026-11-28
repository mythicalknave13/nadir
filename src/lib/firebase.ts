import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, GoogleAIBackend } from 'firebase/ai';
import { getAuth, signInAnonymously, type User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { fetchAndActivate, getRemoteConfig, getValue } from 'firebase/remote-config';

export const firebaseConfig = {
  apiKey: 'AIzaSyAxqq7vqTMXY0QPoAPFHm65YqTH2K6G3A0',
  authDomain: 'nadir-care.firebaseapp.com',
  projectId: 'nadir-care',
  storageBucket: 'nadir-care.firebasestorage.app',
  messagingSenderId: '101400471122',
  appId: '1:101400471122:web:133862f9c459037db5a18b',
};
const RECAPTCHA_ENTERPRISE_SITE_KEY = '6Ler6jQuAAAAAAQDCORhxLF2istTrJnuDlheNF_i';

export const app = initializeApp(firebaseConfig);

// App Check is required by Firebase AI Logic. On localhost we use a debug token
// (printed in the browser console on first run; register it in Firebase console → App Check → Manage debug tokens).
if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)) {
  (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
    import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
}
export const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_ENTERPRISE_SITE_KEY),
  isTokenAutoRefreshEnabled: true,
});

export const ai = getAI(app, { backend: new GoogleAIBackend() });
export const auth = getAuth(app);
export const db = getFirestore(app);

export async function ensureUser(): Promise<User> {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

// Remote Config: lets the cloud model name and rule thresholds be updated without a new release.
const rc = getRemoteConfig(app);
rc.settings.minimumFetchIntervalMillis = 60 * 60 * 1000;
rc.defaultConfig = {
  cloud_model: 'gemini-3.5-flash-lite',
  rules_overrides: '{}',
  force_on_device: false,
};
export async function loadRemoteConfig(): Promise<{ cloudModel: string; rulesOverrides: Record<string, number>; forceOnDevice: boolean }> {
  try { await fetchAndActivate(rc); } catch { /* offline: defaults */ }
  let overrides: Record<string, number> = {};
  try { overrides = JSON.parse(getValue(rc, 'rules_overrides').asString() || '{}'); } catch { overrides = {}; }
  return { cloudModel: getValue(rc, 'cloud_model').asString(), rulesOverrides: overrides, forceOnDevice: getValue(rc, 'force_on_device').asBoolean() };
}
