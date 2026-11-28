#!/usr/bin/env node
/**
 * 方案 B 跨專案遷移腳本：
 * 從來源專案 `ltps-finance-budget`（具名庫 `ltps-finance-data` 的 `/users/{uid}`）
 * 遷移至獨立帳號中心專案 `ltps-account-hub`（`(default)` 資料庫的 `/accounts/{uid}`），
 * 並在 `ltps-account-hub` 的 Firebase Auth 建立對應帳號（保留完全相同 UID！）與寫入 Custom Claims。
 *
 * 憑證支援兩種方式：
 * 1. 本機 ADC（推薦，若您是兩專案的 Owner）：執行一次 `gcloud auth application-default login` 即可直接跑
 * 2. 服務帳戶 JSON 檔：
 *    SOURCE_GOOGLE_APPLICATION_CREDENTIALS=/path/to/finance-sa.json \
 *    TARGET_GOOGLE_APPLICATION_CREDENTIALS=/path/to/hub-sa.json \
 *    npm run migrate:finance
 *
 * 用法：
 *   npm run migrate:finance:dry-run
 *   npm run migrate:finance
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const {
  DEFAULT_APPS,
  FIRESTORE_DATABASE_ID,
  HUB_PROJECT_ID,
  isBootstrapSuperAdminEmail,
} = require('../functions/lib/config.cjs');
const { buildCustomClaims, measureClaimsBytes } = require('../functions/lib/claims.cjs');

const SOURCE_PROJECT_ID = process.env.SOURCE_FIREBASE_PROJECT_ID || 'ltps-finance-budget';
const SOURCE_DB_ID = process.env.SOURCE_FIRESTORE_DB || 'ltps-finance-data';
const TARGET_PROJECT_ID = process.env.HUB_FIREBASE_PROJECT_ID || HUB_PROJECT_ID;
const VALID_FINANCE_MODULES = new Set(DEFAULT_APPS.finance.modules.map((m) => m.key));

function resolveCredential(jsonPath) {
  if (jsonPath) return cert(JSON.parse(readFileSync(jsonPath, 'utf8')));
  return applicationDefault();
}

/**
 * 純轉換函式（供單元測試與正式遷移共用）。
 */
export function transformFinanceUserDoc(uid, legacy, now = new Date().toISOString()) {
  const email = typeof legacy?.email === 'string' ? legacy.email.trim().toLowerCase() : '';
  const isBootstrap = isBootstrapSuperAdminEmail(email);
  const status = legacy?.status === 'active' ? 'active' : 'disabled';
  const role = legacy?.role === 'admin' ? 'admin' : 'editor';

  const rawModules = Array.isArray(legacy?.modules) ? legacy.modules : [];
  const hasPrincipalBoard = rawModules.includes('principalBoard');
  const financeModules = role === 'admin'
    ? []
    : [...new Set(rawModules.filter((k) => VALID_FINANCE_MODULES.has(k)))];

  const apps = {
    finance: {
      status,
      role,
      modules: financeModules,
      updatedAt: legacy?.updatedAt || legacy?.createdAt || now,
      updatedBy: legacy?.updatedBy || legacy?.createdBy || 'migration-script',
    },
  };

  if (role === 'admin' || hasPrincipalBoard) {
    apps.board = {
      status,
      role: role === 'admin' ? 'admin' : 'viewer',
      modules: [],
      updatedAt: now,
      updatedBy: 'migration-script',
    };
  }

  return {
    uid,
    email,
    name: typeof legacy?.name === 'string' ? legacy.name.trim() : '',
    dept: typeof legacy?.dept === 'string' ? legacy.dept.trim() : '其他',
    jobTitle: typeof legacy?.jobTitle === 'string' ? legacy.jobTitle.trim() : '',
    globalStatus: isBootstrap ? 'active' : status,
    isSuperAdmin: isBootstrap,
    claimsVersion: 1,
    externalUids: {
      [SOURCE_PROJECT_ID]: uid,
    },
    apps,
    createdAt: legacy?.createdAt || now,
    createdBy: legacy?.createdBy || 'migration-script',
    updatedAt: now,
    updatedBy: 'migration-script',
    migratedFrom: `${SOURCE_PROJECT_ID}/${SOURCE_DB_ID}`,
  };
}

async function ensureHubAuthUser(hubAuth, account) {
  try {
    await hubAuth.getUser(account.uid);
    await hubAuth.updateUser(account.uid, {
      email: account.email,
      displayName: account.name || undefined,
      disabled: account.globalStatus !== 'active',
    });
    return account.uid;
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
  }

  try {
    await hubAuth.createUser({
      uid: account.uid,
      email: account.email,
      emailVerified: true,
      displayName: account.name || undefined,
      disabled: account.globalStatus !== 'active',
    });
    return account.uid;
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      const existing = await hubAuth.getUserByEmail(account.email);
      return existing.uid;
    }
    throw err;
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');

  const sourceApp = initializeApp(
    {
      credential: resolveCredential(process.env.SOURCE_GOOGLE_APPLICATION_CREDENTIALS),
      projectId: SOURCE_PROJECT_ID,
    },
    'source-finance',
  );
  const targetApp = initializeApp(
    {
      credential: resolveCredential(process.env.TARGET_GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS),
      projectId: TARGET_PROJECT_ID,
    },
    'target-hub',
  );

  const sourceDb = getFirestore(sourceApp, SOURCE_DB_ID);
  const targetDb = FIRESTORE_DATABASE_ID === '(default)'
    ? getFirestore(targetApp)
    : getFirestore(targetApp, FIRESTORE_DATABASE_ID);
  const hubAuth = getAuth(targetApp);

  const usersSnap = await sourceDb.collection('users').get();
  console.log(`從 "${SOURCE_PROJECT_ID}/${SOURCE_DB_ID}/users" 讀取到 ${usersSnap.size} 筆帳號，目標專案為 "${TARGET_PROJECT_ID}"。`);

  const now = new Date().toISOString();
  let migrated = 0;

  for (const docSnap of usersSnap.docs) {
    const transformed = transformFinanceUserDoc(docSnap.id, docSnap.data(), now);
    const claims = buildCustomClaims(transformed, DEFAULT_APPS);
    const bytes = measureClaimsBytes(claims);

    if (dryRun) {
      console.log(
        `[dry-run] ${transformed.uid} | ${transformed.email} | global=${transformed.globalStatus} | sa=${transformed.isSuperAdmin} | finance=${transformed.apps.finance.role}(${transformed.apps.finance.modules.length}) | board=${transformed.apps.board?.role || '-'} | claims=${bytes}B`,
      );
      migrated += 1;
      continue;
    }

    const hubUid = await ensureHubAuthUser(hubAuth, transformed);
    const finalDoc = { ...transformed, uid: hubUid };
    await targetDb.collection('accounts').doc(hubUid).set(finalDoc, { merge: true });
    await hubAuth.setCustomUserClaims(hubUid, claims);
    migrated += 1;
  }

  console.log(`${dryRun ? '[dry-run] 預覽完成' : '✓ 跨專案遷移完成'}：共處理 ${migrated} 筆帳號。`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('遷移失敗：', err);
    process.exitCode = 1;
  });
}
