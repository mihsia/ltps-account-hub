import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

const PROJECT_ID = 'demo-ltps-accounts';
let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'accounts', 'u1'), { email: 'u1@tmail.ilc.edu.tw', globalStatus: 'active', claimsVersion: 1 });
    await setDoc(doc(db, 'accounts', 'u2'), { email: 'u2@tmail.ilc.edu.tw', globalStatus: 'active', claimsVersion: 1 });
    await setDoc(doc(db, 'apps', 'finance'), { id: 'finance', name: '財務預算系統' });
    await setDoc(doc(db, 'accountLogs', 'log1'), { action: 'create', scope: 'global' });
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe('ltps-accounts Firestore Security Rules', () => {
  it('未登入者無法讀取任何集合', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'accounts', 'u1')));
    await assertFails(getDoc(doc(db, 'apps', 'finance')));
    await assertFails(getDoc(doc(db, 'accountLogs', 'log1')));
  });

  it('一般使用者僅可 get 本人帳號文件與讀取 /apps，不可列舉名單、查他人或直接寫入', async () => {
    const db = testEnv.authenticatedContext('u1', { g: 1, sa: 0, v: 1 }).firestore();
    await assertSucceeds(getDoc(doc(db, 'accounts', 'u1')));
    await assertSucceeds(getDoc(doc(db, 'apps', 'finance')));

    await assertFails(getDoc(doc(db, 'accounts', 'u2')));
    await assertFails(getDocs(collection(db, 'accounts')));
    await assertFails(getDocs(collection(db, 'accountLogs')));
    await assertFails(setDoc(doc(db, 'accounts', 'u1'), { isSuperAdmin: true }, { merge: true }));
    await assertFails(setDoc(doc(db, 'apps', 'evil'), { name: 'evil' }));
  });

  it('校級超級管理員（g=1, sa=1）可讀取全校名單與稽核紀錄，但仍不可繞過 Cloud Functions 直接寫入', async () => {
    const db = testEnv.authenticatedContext('super1', { g: 1, sa: 1, v: 1 }).firestore();
    await assertSucceeds(getDocs(collection(db, 'accounts')));
    await assertSucceeds(getDocs(collection(db, 'accountLogs')));
    await assertFails(setDoc(doc(db, 'accounts', 'u1'), { name: 'bypass' }, { merge: true }));
  });

  it('已被全校停用的超管（g=0, sa=1）不可讀取全校名單或稽核紀錄', async () => {
    const db = testEnv.authenticatedContext('super1', { g: 0, sa: 1, v: 2 }).firestore();
    await assertFails(getDocs(collection(db, 'accounts')));
    await assertFails(getDocs(collection(db, 'accountLogs')));
  });
});
