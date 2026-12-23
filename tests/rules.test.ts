import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
const settings = { nickname: 'Lan', cycleLength: 28, periodLength: 5 };
const period = { start: '2026-12-01', end: null };

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-moon-day-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const as = (uid: string) => env.authenticatedContext(uid).firestore();

it('chủ tài khoản đọc, ghi, xóa được dữ liệu của mình', async () => {
  const db = as('lan');
  await assertSucceeds(setDoc(doc(db, 'users/lan'), settings));
  await assertSucceeds(setDoc(doc(db, 'users/lan/periods/2026-12-01'), period));
  await assertSucceeds(setDoc(doc(db, 'users/lan/periods/2026-12-01'), { ...period, end: '2026-12-05' }));
  expect((await getDocs(collection(db, 'users/lan/periods'))).size).toBe(1);
  await assertSucceeds(deleteDoc(doc(db, 'users/lan/periods/2026-12-01')));
  await assertSucceeds(deleteDoc(doc(db, 'users/lan')));
});

it('người khác và khách không đọc hay ghi được', async () => {
  for (const db of [as('other'), env.unauthenticatedContext().firestore()]) {
    await assertFails(getDoc(doc(db, 'users/lan')));
    await assertFails(getDocs(collection(db, 'users/lan/periods')));
    await assertFails(setDoc(doc(db, 'users/lan'), settings));
    await assertFails(setDoc(doc(db, 'users/lan/periods/2026-12-01'), period));
  }
});

it('từ chối dữ liệu sai', async () => {
  const db = as('lan');
  await assertFails(setDoc(doc(db, 'users/lan'), { ...settings, cycleLength: 500 }));
  await assertFails(setDoc(doc(db, 'users/lan'), { ...settings, extra: 1 }));
  await assertFails(setDoc(doc(db, 'users/lan/periods/khac'), period));
  await assertFails(setDoc(doc(db, 'users/lan/periods/2026-12-01'), { ...period, end: '2026-11-01' }));
  await assertFails(setDoc(doc(db, 'other/x'), { a: 1 }));
});
