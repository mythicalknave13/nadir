import { describe, expect, it } from 'vitest';
import { InferenceMode } from 'firebase/ai';
import { decide } from './policy';

const off = { cloudConsent: false, neverCloud: false };
const consent = { cloudConsent: true, neverCloud: false };
const never = { cloudConsent: false, neverCloud: true };

describe('privacy tiers', () => {
  it('health data runs ONLY_ON_DEVICE by default', () => {
    expect(decide('explain', 'Hb 9.6', 'en', 'available', off).mode).toBe(InferenceMode.ONLY_ON_DEVICE);
  });
  it('health data is blocked, not sent, when there is no on-device model and no consent', () => {
    const d = decide('explain', 'Hb 9.6', 'en', 'unsupported', off);
    expect(d.blocked).toBeTruthy();
  });
  it('with consent, health data prefers the device and may fall back to cloud', () => {
    expect(decide('explain', 'Hb 9.6', 'en', 'unsupported', consent).mode).toBe(InferenceMode.PREFER_ON_DEVICE);
  });
  it('Malayalam output needs consent', () => {
    expect(decide('explain', 'Hb 9.6', 'ml', 'available', off).blocked).toBeTruthy();
    expect(decide('explain', 'Hb 9.6', 'ml', 'available', consent).mode).toBe(InferenceMode.ONLY_IN_CLOUD);
  });
  it('general education always goes ONLY_IN_CLOUD', () => {
    expect(decide('learn', 'What is ANC?', 'en', 'available', off).mode).toBe(InferenceMode.ONLY_IN_CLOUD);
  });
  it('"never use cloud" blocks every cloud path', () => {
    expect(decide('learn', 'What is ANC?', 'en', 'available', never).blocked).toBeTruthy();
    expect(decide('explain', 'Hb 9.6', 'ml', 'available', never).blocked).toBeTruthy();
    expect(decide('explain', 'Hb 9.6', 'en', 'available', never).mode).toBe(InferenceMode.ONLY_ON_DEVICE);
  });
  it('the remote kill switch overrides consent', () => {
    expect(decide('explain', 'Hb 9.6', 'en', 'unsupported', consent, true).blocked).toBeTruthy();
  });
});
