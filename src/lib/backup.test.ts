import { describe, expect, it } from 'vitest';
import { lockBackup, unlockBackup } from './backup';

const dump = { reports: [{ id: 'r1', addedAt: '', collectedOn: '2026-11-27', fileName: 'x.pdf', confirmed: true, rows: [] }], checkins: [{ date: '2026-11-28', at: 'now', tempC: 38.4 }] };

describe('password-locked backup', () => {
  it('round-trips with the right password', async () => {
    const f = await lockBackup(dump, 'correct horse');
    expect(await unlockBackup(f, 'correct horse')).toEqual(dump);
  });
  it('contains no readable health data', async () => {
    const f = await lockBackup(dump, 'correct horse');
    expect(JSON.stringify(f)).not.toMatch(/38\.4|x\.pdf|2026-11-27/);
  });
  it('refuses a wrong password and short passwords', async () => {
    const f = await lockBackup(dump, 'correct horse');
    await expect(unlockBackup(f, 'wrong horse')).rejects.toThrow(/Wrong password/);
    await expect(lockBackup(dump, 'short')).rejects.toThrow(/8 characters/);
  });
});
