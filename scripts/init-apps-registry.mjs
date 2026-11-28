#!/usr/bin/env node
/**
 * 初始化 ltps-accounts 資料庫的 /apps 系統註冊表（finance、board、patrol）。
 * 用法：
 *   node scripts/init-apps-registry.mjs --dry-run
 *   node scripts/init-apps-registry.mjs
 */
import { createRequire } from 'node:module';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const { DEFAULT_APPS, FIRESTORE_DATABASE_ID } = require('../functions/lib/config.cjs');

const dryRun = process.argv.includes('--dry-run');

async function main() {
  if (dryRun) {
    console.log(`[dry-run] 即將寫入資料庫 "${FIRESTORE_DATABASE_ID}" 的 /apps 系統清單：`);
    for (const [id, def] of Object.entries(DEFAULT_APPS)) {
      console.log(`  - /apps/${id}: ${def.name}（${def.roles.length} 個角色，${def.modules.length} 個模組）`);
    }
    return;
  }

  initializeApp({
    credential: applicationDefault(),
    projectId: process.env.FIREBASE_PROJECT_ID || 'ltps-finance-budget',
  });

  const db = getFirestore(FIRESTORE_DATABASE_ID);
  const now = new Date().toISOString();

  for (const [id, def] of Object.entries(DEFAULT_APPS)) {
    await db.collection('apps').doc(id).set(
      { ...def, updatedAt: now, updatedBy: 'init-script' },
      { merge: true },
    );
    console.log(`✓ 已註冊 /apps/${id}（${def.name}）`);
  }
  console.log('完成系統註冊表初始化。');
}

main().catch((err) => {
  console.error('初始化失敗：', err);
  process.exitCode = 1;
});
