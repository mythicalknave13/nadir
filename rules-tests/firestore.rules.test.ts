// Database rule tests (Firestore emulator). Run with: npm run test:rules (needs Java).
// Prove that the care-circle can only ever hold rule-decided alerts with no health values.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
const CODE = 'ABCDE-FGHJK';

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nadir', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const signedIn = () => env.authenticatedContext('patient').firestore();
const alerts = (db: ReturnType<typeof signedIn>, code = CODE) => collection(db, 'circles', code, 'alerts');
const good = () => ({ level: 'call_now', title: 'Temperature 38.4°C during chemo', at: serverTimestamp(), decidedBy: 'rules' });

describe('care-circle alerts', () => {
  it('accepts a rule-decided alert with only level, title, time', async () => {
    await assertSucceeds(addDoc(alerts(signedIn()), good()));
  });
  it('rejects an alert that was not decided by the rules', async () => {
    await assertFails(addDoc(alerts(signedIn()), { ...good(), decidedBy: 'ai' }));
    const { decidedBy: _drop, ...noSource } = good();
    await assertFails(addDoc(alerts(signedIn()), noSource));
  });
  it('rejects any health values or extra fields', async () => {
    await assertFails(addDoc(alerts(signedIn()), { ...good(), anc: 392 }));
    await assertFails(addDoc(alerts(signedIn()), { ...good(), patientName: 'Anitha' }));
  });
  it('rejects unknown alert levels and long titles', async () => {
    await assertFails(addDoc(alerts(signedIn()), { ...good(), level: 'panic' }));
    await assertFails(addDoc(alerts(signedIn()), { ...good(), title: 'x'.repeat(121) }));
  });
  it('rejects a client-chosen timestamp', async () => {
    await assertFails(addDoc(alerts(signedIn()), { ...good(), at: new Date(2020, 0, 1) }));
  });
  it('rejects signed-out users and malformed circle codes', async () => {
    await assertFails(addDoc(alerts(env.unauthenticatedContext().firestore()), good()));
    await assertFails(getDocs(alerts(env.unauthenticatedContext().firestore())));
    await assertFails(addDoc(alerts(signedIn(), 'SHORT'), good()));
  });
  it('alerts can never be edited or deleted', async () => {
    const db = signedIn();
    const ref = doc(db, 'circles', CODE, 'alerts', 'a1');
    await assertSucceeds(setDoc(ref, good()));
    await assertFails(updateDoc(ref, { title: 'changed' }));
    await assertFails(deleteDoc(ref));
  });
  it('nothing else in the database is readable or writable', async () => {
    await assertFails(setDoc(doc(signedIn(), 'reports', 'r1'), { anc: 392 }));
    await assertFails(getDocs(collection(signedIn(), 'reports')));
  });
});
