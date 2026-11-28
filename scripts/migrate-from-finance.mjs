#!/usr/bin/env node
/**
 * 將既有 ltps-finance-data 資料庫的 /users/{uid} 遷移至獨立帳號庫 ltps-accounts/accounts/{uid}，
 * 並同步寫入每個使用者的 Firebase Auth Custom Claims。
 *
 * 轉換規則：
 * - 保留原始 Firebase Auth UID（確保 years/auditLogs 的 actorUid 完全不中斷）
 * - 原 status ('active' | 'disabled') 同時對映到 globalStatus 與 apps.finance.status
 * - 原 modules 若包含 'principalBoard'，自動拆分移轉至 apps.board = { status: 'active', role: 'viewer' }
 * - 原 finance admin 同時賦予 board admin，保留原校長儀表板存取權
 * - mihsia@gmail.com 自動標記為 isSuperAdmin: true
 *
 * 用法：
 *   node scripts/migrate-from-finance.mjs --dry-run
 *   node scripts/migrate-from-finance.mjs
 */
import { createRequire } from 'node:module';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const {
  DEFAULT_APPS,
  FIRESTORE_DATABASE_ID,
  isBootstrapSuperAdminEmail,
} = require('../functions/lib/config.cjs');
const { buildCustomClaims, measureClaimsBytes } = require('../functions/lib/claims.cjs');

const SOURCE_DB_ID = process.env.SOURCE_FIRESTORE_DB || 'ltps-finance-data';
const VALID_FINANCE_MODULES = new Set(DEFAULT_APPS.finance.modules.map((m) => m.key));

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
    apps,
    createdAt: legacy?.createdAt || now,
    createdBy: legacy?.createdBy || 'migration-script',
    updatedAt: now,
    updatedBy: 'migration-script',
    migratedFrom: SOURCE_DB_ID,
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  initializeApp({
    credential: applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID || 'ltps-finance-budget',
  });

  const sourceDb = getFirestore(SOURCE_DB_ID);
  const targetDb = getFirestore(FIRESTORE_DATABASE_ID);
  const auth = getAuth();

  const usersSnap = await sourceDb.collection('users').get();
  console.log(`從 "${SOURCE_DB_ID}/users" 讀取到 ${usersSnap.size} 筆帳號。`);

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

    await targetDb.collection('accounts').doc(transformed.uid).set(transformed, { merge: true });
    try {
      await auth.setCustomUserClaims(transformed.uid, claims);
    } catch (err) {
      console.warn(`⚠ UID ${transformed.uid}（${transformed.email}）設定 Custom Claims 失敗：${err.message}`);
    }
    migrated += 1;
  }

  console.log(`${dryRun ? '[dry-run] 預覽完成' : '✓ 遷移完成'}：共處理 ${migrated} 筆帳號。`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('遷移失敗：', err);
    process.exitCode = 1;
  });
}
