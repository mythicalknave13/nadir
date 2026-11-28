// Password-locked backup of everything Nadir keeps on this device.
// AES-GCM 256 with a key derived from the password (PBKDF2-SHA256, 310,000 rounds). The password never leaves the device
// and is not stored; without it the file cannot be read, including by us.
import type { Dump } from './store';

const ROUNDS = 310_000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u: Uint8Array) => { let s = ''; u.forEach(b => (s += String.fromCharCode(b))); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function keyFrom(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: ROUNDS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export interface BackupFile { format: 'nadir-backup'; version: 1; created: string; kdf: string; salt: string; iv: string; data: string }

export async function lockBackup(dump: Dump, password: string): Promise<BackupFile> {
  if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), enc.encode(JSON.stringify(dump)));
  return { format: 'nadir-backup', version: 1, created: new Date().toISOString(), kdf: `PBKDF2-SHA256-${ROUNDS}`, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(ct)) };
}

export async function unlockBackup(file: BackupFile, password: string): Promise<Dump> {
  if (file?.format !== 'nadir-backup') throw new Error('This is not a Nadir backup file.');
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(file.iv) as BufferSource }, await keyFrom(password, unb64(file.salt)), unb64(file.data) as BufferSource);
    return JSON.parse(dec.decode(pt)) as Dump;
  } catch { throw new Error('Wrong password, or the file is damaged.'); }
}
