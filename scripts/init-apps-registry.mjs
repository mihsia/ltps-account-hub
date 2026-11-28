#!/usr/bin/env node
/**
 * 初始化獨立帳號中心專案（ltps-account-hub）的 /apps 系統註冊表（finance、board、patrol）。
 * 用法：
 *   node scripts/init-apps-registry.mjs --dry-run
 *   node scripts/init-apps-registry.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const require = createRequire(import.meta.url);
const { DEFAULT_APPS, FIRESTORE_DATABASE_ID, HUB_PROJECT_ID } = require('../functions/lib/config.cjs');

const dryRun = process.argv.includes('--dry-run');

function resolveCredential(envPath) {
  if (envPath) return cert(JSON.parse(readFileSync(envPath, 'utf8')));
  return applicationDefault();
}

async function main() {
  const projectId = process.env.HUB_FIREBASE_PROJECT_ID || HUB_PROJECT_ID;
  if (dryRun) {
    console.log(`[dry-run] 即將寫入專案 "${projectId}" 資料庫 "${FIRESTORE_DATABASE_ID}" 的 /apps 系統清單：`);
    for (const [id, def] of Object.entries(DEFAULT_APPS)) {
      console.log(`  - /apps/${id}: ${def.name}（targetProject=${def.targetProjectId}, ${def.roles.length} 個角色, ${def.modules.length} 個模組）`);
    }
    return;
  }

  const app = initializeApp({
    credential: resolveCredential(process.env.TARGET_GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS),
    projectId,
  });

  const db = FIRESTORE_DATABASE_ID === '(default)' ? getFirestore(app) : getFirestore(app, FIRESTORE_DATABASE_ID);
  const now = new Date().toISOString();

  for (const [id, def] of Object.entries(DEFAULT_APPS)) {
    await db.collection('apps').doc(id).set(
      { ...def, updatedAt: now, updatedBy: 'init-script' },
      { merge: true },
    );
    console.log(`✓ 已註冊 /apps/${id}（${def.name} → ${def.targetProjectId}）`);
  }
  console.log('完成系統註冊表初始化。');
}

main().catch((err) => {
  console.error('初始化失敗：', err);
  process.exitCode = 1;
});
