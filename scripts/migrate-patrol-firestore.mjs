#!/usr/bin/env node
/**
 * 校園巡堂系統 Firestore 跨專案獨立遷移腳本：
 * 將原掛載於 `ltps-finance-budget` 具名資料庫 `ai-studio-9d361379-3d22-4eab-900d-bfec11a69f10`
 * 的巡堂業務資料（含 timetableArchives/{archiveId}/slots 子集合），完整複製到全新的獨立
 * Firebase 專案（例如 `ltps-campus-patrol`）的 `(default)` 資料庫。
 *
 * 舊版單機帳號集合（allowedAccounts / admins / userPrivate）會略過不搬移，
 * 因為帳號與權限已統一交由 `ltps-account-hub` 管理。
 *
 * 用法：
 *   SOURCE_GOOGLE_APPLICATION_CREDENTIALS=~/Desktop/ltps-keys/finance-sa.json \
 *   TARGET_GOOGLE_APPLICATION_CREDENTIALS=~/Desktop/ltps-keys/patrol-sa.json \
 *   npm run migrate:patrol:dry-run
 *
 *   SOURCE_GOOGLE_APPLICATION_CREDENTIALS=~/Desktop/ltps-keys/finance-sa.json \
 *   TARGET_GOOGLE_APPLICATION_CREDENTIALS=~/Desktop/ltps-keys/patrol-sa.json \
 *   npm run migrate:patrol
 */
import { readFileSync } from 'node:fs';
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export const PATROL_OPERATIONAL_COLLECTIONS = [
  'schoolSettings',
  'staffProfiles',
  'timetables',
  'timetableArchives',
  'leaveRecords',
  'patrolLogs',
  'absences',
  'incidents',
];

export const PATROL_SUBCOLLECTIONS = {
  timetableArchives: ['slots'],
};

const SOURCE_PROJECT_ID = process.env.SOURCE_FIREBASE_PROJECT_ID || 'ltps-finance-budget';
const SOURCE_DB_ID =
  process.env.SOURCE_PATROL_FIRESTORE_DB || 'ai-studio-9d361379-3d22-4eab-900d-bfec11a69f10';
const TARGET_DB_ID = process.env.TARGET_PATROL_FIRESTORE_DB || '(default)';
const BATCH_LIMIT = 400;

export function parseServiceAccountFile(jsonPath) {
  if (!jsonPath) return null;
  return JSON.parse(readFileSync(jsonPath, 'utf8'));
}

export function resolveTargetProjectId(envProjectId, targetSaJson) {
  if (envProjectId && envProjectId.trim()) return envProjectId.trim();
  if (targetSaJson?.project_id) return String(targetSaJson.project_id).trim();
  return 'ltps-campus-patrol';
}

function getDb(app, databaseId) {
  if (!databaseId || databaseId === '(default)') return getFirestore(app);
  return getFirestore(app, databaseId);
}

async function commitInChunks(targetDb, operations) {
  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    const chunk = operations.slice(i, i + BATCH_LIMIT);
    const batch = targetDb.batch();
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    await batch.commit();
  }
}

export async function copyCollectionRecursive({
  sourceDb,
  targetDb,
  collectionPath,
  subcollectionNames = [],
  dryRun = false,
}) {
  const snap = await sourceDb.collection(collectionPath).get();
  const operations = [];
  let subDocCount = 0;

  for (const docSnap of snap.docs) {
    operations.push({
      ref: targetDb.collection(collectionPath).doc(docSnap.id),
      data: docSnap.data(),
    });

    for (const subName of subcollectionNames) {
      const subPath = `${collectionPath}/${docSnap.id}/${subName}`;
      const subSnap = await sourceDb.collection(subPath).get();
      for (const subDoc of subSnap.docs) {
        subDocCount += 1;
        operations.push({
          ref: targetDb.collection(subPath).doc(subDoc.id),
          data: subDoc.data(),
        });
      }
    }
  }

  if (!dryRun && operations.length > 0) {
    await commitInChunks(targetDb, operations);
  }

  return {
    collectionPath,
    docCount: snap.size,
    subDocCount,
    totalWritten: dryRun ? 0 : operations.length,
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const sourceSa = parseServiceAccountFile(process.env.SOURCE_GOOGLE_APPLICATION_CREDENTIALS);
  const targetSa = parseServiceAccountFile(process.env.TARGET_GOOGLE_APPLICATION_CREDENTIALS);
  const targetProjectId = resolveTargetProjectId(process.env.TARGET_FIREBASE_PROJECT_ID, targetSa);

  const sourceApp = initializeApp(
    {
      credential: sourceSa ? cert(sourceSa) : applicationDefault(),
      projectId: SOURCE_PROJECT_ID,
    },
    'patrol-migration-source',
  );
  const targetApp = initializeApp(
    {
      credential: targetSa ? cert(targetSa) : applicationDefault(),
      projectId: targetProjectId,
    },
    'patrol-migration-target',
  );

  const sourceDb = getDb(sourceApp, SOURCE_DB_ID);
  const targetDb = getDb(targetApp, TARGET_DB_ID);

  console.log(
    `${dryRun ? '[dry-run] ' : ''}來源：${SOURCE_PROJECT_ID} / ${SOURCE_DB_ID} -> 目標：${targetProjectId} / ${TARGET_DB_ID}`,
  );

  let grandTotal = 0;
  for (const col of PATROL_OPERATIONAL_COLLECTIONS) {
    const subs = PATROL_SUBCOLLECTIONS[col] || [];
    const res = await copyCollectionRecursive({
      sourceDb,
      targetDb,
      collectionPath: col,
      subcollectionNames: subs,
      dryRun,
    });
    grandTotal += res.docCount + res.subDocCount;
    const subLabel = subs.length > 0 ? `（含子集合 ${subs.join(', ')}: ${res.subDocCount} 筆）` : '';
    console.log(
      `  ${dryRun ? '[dry-run] ' : '✓ '}${col}: ${res.docCount} 筆${subLabel}`,
    );
  }

  console.log(
    dryRun
      ? `[dry-run] 預覽完成：預計搬移 ${grandTotal} 筆巡堂業務文件（略過舊版 allowedAccounts/admins/userPrivate）。`
      : `✓ 遷移完成：已成功搬移 ${grandTotal} 筆巡堂業務文件至 ${targetProjectId} / ${TARGET_DB_ID}。`,
  );
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/^.*\//, ''));
if (isMain) {
  main().catch((err) => {
    console.error('巡堂 Firestore 遷移失敗：', err);
    process.exit(1);
  });
}
