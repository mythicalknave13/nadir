// Care circle: the patient shares a code with a caregiver. Only alert events are shared
// (level, short title, time). No lab values, names or report files ever leave the device.
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { db, ensureUser } from './firebase';
import type { Level } from './rules';

export interface CircleAlert { id: string; level: Level; title: string; at: Date | null }

export function newCircleCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map(b => alphabet[b % alphabet.length]).join('').replace(/(.{5})/, '$1-');
}

export async function sendCircleAlert(code: string, level: Level, title: string) {
  await ensureUser();
  await addDoc(collection(db, 'circles', code, 'alerts'), { level, title: title.slice(0, 120), at: serverTimestamp(), decidedBy: 'rules' });
}

export function watchCircle(code: string, cb: (a: CircleAlert[]) => void) {
  let unsub = () => {};
  ensureUser().then(() => {
    unsub = onSnapshot(query(collection(db, 'circles', code, 'alerts'), orderBy('at', 'desc'), limit(20)), snap => {
      cb(snap.docs.map(d => ({ id: d.id, level: d.get('level'), title: d.get('title'), at: d.get('at')?.toDate?.() ?? null })));
    });
  });
  return () => unsub();
}
