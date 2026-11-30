const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const {
  beforeUserCreated,
  beforeUserSignedIn,
  HttpsError: IdentityHttpsError,
} = require('firebase-functions/v2/identity');
const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const {
  FIRESTORE_DATABASE_ID,
  DEFAULT_APPS,
  isBootstrapSuperAdminEmail,
} = require('./lib/config.cjs');
const { buildCustomClaims } = require('./lib/claims.cjs');
const {
  evaluateAppTokenEligibility,
  buildProjectScopedClaims,
  parseServiceAccountsMap,
} = require('./lib/tokenBroker.cjs');
const {
  resolveActorContext,
  canViewHub,
  canManageHub,
  canViewAppAccounts,
  canManageAppAccounts,
  assertCanMutateAccount,
  assertCanDeleteApp,
  projectAccountForCaller,
} = require('./lib/permissions.cjs');
const {
  validateProfileFields,
  validateAppAccessFields,
  validateStatus,
  validateAppDefinition,
  normalizeImportRow,
  describeSignInDenial,
} = require('./lib/validation.cjs');

initializeApp();

const appServiceAccountsSecret = defineSecret('APP_SERVICE_ACCOUNTS');

function getAccountsDb() {
  if (!FIRESTORE_DATABASE_ID || FIRESTORE_DATABASE_ID === '(default)') {
    return getFirestore();
  }
  return getFirestore(FIRESTORE_DATABASE_ID);
}

function getTargetProjectAuth(targetProjectId, serviceAccountsMap) {
  const appName = `broker-${targetProjectId}`;
  const existing = getApps().find((a) => a.name === appName);
  if (existing) return getAuth(existing);

  const serviceAccount = serviceAccountsMap[targetProjectId];
  if (!serviceAccount) {
    throw new HttpsError(
      'failed-precondition',
      `尚未在帳號中心 Secret（APP_SERVICE_ACCOUNTS）設定目標專案「${targetProjectId}」的服務帳戶金鑰`,
    );
  }
  const targetApp = initializeApp(
    {
      credential: cert(serviceAccount),
      projectId: targetProjectId,
    },
    appName,
  );
  return getAuth(targetApp);
}

async function loadAppsMap(db) {
  const snap = await db.collection('apps').get();
  const map = { ...DEFAULT_APPS };
  snap.forEach((doc) => {
    map[doc.id] = { id: doc.id, ...doc.data() };
  });
  return map;
}

async function findAccountByEmail(db, email) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalized) return null;
  const snap = await db.collection('accounts').where('email', '==', normalized).limit(1).get();
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { uid: d.id, ...d.data() };
}

async function ensureBootstrapAccount(db, uid, email, appsMap) {
  if (!isBootstrapSuperAdminEmail(email)) return null;
  const ref = db.collection('accounts').doc(uid);
  const snap = await ref.get();
  if (snap.exists) return { uid: snap.id, ...snap.data() };

  const now = new Date().toISOString();
  const docData = {
    uid,
    email: email.trim().toLowerCase(),
    name: '系統管理員',
    dept: '校長室',
    jobTitle: '系統管理員',
    globalStatus: 'active',
    isSuperAdmin: true,
    claimsVersion: 1,
    apps: {
      finance: { status: 'active', role: 'admin', modules: [], updatedAt: now, updatedBy: uid },
      board: { status: 'active', role: 'admin', modules: [], updatedAt: now, updatedBy: uid },
      patrol: { status: 'active', role: 'admin', modules: [], updatedAt: now, updatedBy: uid },
      portal: { status: 'active', role: 'admin', modules: [], updatedAt: now, updatedBy: uid },
    },
    createdAt: now,
    createdBy: uid,
    updatedAt: now,
    updatedBy: uid,
  };
  await ref.set(docData);
  const claims = buildCustomClaims(docData, appsMap);
  await getAuth().setCustomUserClaims(uid, claims);
  return docData;
}

async function requireActor(request, db, appsMap) {
  const callerUid = request.auth?.uid;
  const callerEmail = request.auth?.token?.email || '';
  if (!callerUid) throw new HttpsError('unauthenticated', '請先登入');

  const snap = await db.collection('accounts').doc(callerUid).get();
  let accountDoc = snap.exists ? { uid: snap.id, ...snap.data() } : null;
  if (!accountDoc && isBootstrapSuperAdminEmail(callerEmail)) {
    accountDoc = await ensureBootstrapAccount(db, callerUid, callerEmail, appsMap);
  }
  const actor = resolveActorContext({
    uid: callerUid,
    email: callerEmail,
    accountDoc,
    appsMap,
  });
  if (!actor.globalActive) {
    throw new HttpsError('permission-denied', '此帳號尚未啟用或已全校停用');
  }
  return actor;
}

async function syncClaims(uid, accountDoc, appsMap) {
  const claims = buildCustomClaims(accountDoc, appsMap);
  await getAuth().setCustomUserClaims(uid, claims);
  return claims;
}

function writeLog(db, entry) {
  return db.collection('accountLogs').add({
    ...entry,
    createdAt: new Date().toISOString(),
  });
}

// ---------------------------------------------------------------------------
// Firebase Auth Blocking Functions（全校統一入口守門）
// ---------------------------------------------------------------------------

async function assertListedGlobalAccount(event) {
  const email = event.data?.email || '';
  const db = getAccountsDb();
  const accountDoc = await findAccountByEmail(db, email);
  const denial = describeSignInDenial(accountDoc, email);
  if (denial) throw new IdentityHttpsError('permission-denied', denial);
}

exports.accounts_beforeCreate = beforeUserCreated(async (event) => {
  await assertListedGlobalAccount(event);
});

exports.accounts_beforeSignIn = beforeUserSignedIn(async (event) => {
  await assertListedGlobalAccount(event);
});

// ---------------------------------------------------------------------------
// 查詢自身權限與系統資訊
// ---------------------------------------------------------------------------

exports.accounts_getMyAccess = onCall(async (request) => {
  const callerUid = request.auth?.uid;
  const callerEmail = request.auth?.token?.email || '';
  if (!callerUid) throw new HttpsError('unauthenticated', '請先登入');

  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);

  const snap = await db.collection('accounts').doc(callerUid).get();
  let accountDoc = snap.exists ? { uid: snap.id, ...snap.data() } : null;
  if (!accountDoc && isBootstrapSuperAdminEmail(callerEmail)) {
    accountDoc = await ensureBootstrapAccount(db, callerUid, callerEmail, appsMap);
  }
  if (!accountDoc) {
    return { exists: false, account: null, appConfig: null };
  }

  // 若使用者的 JWT Claims 版本落後或尚未寫入，順便補寫一次讓前端刷新即同步
  const tokenVersion = request.auth?.token?.v;
  const expectedVersion = accountDoc.claimsVersion || 1;
  let claimsSynced = false;
  if (tokenVersion !== expectedVersion) {
    await syncClaims(callerUid, accountDoc, appsMap);
    claimsSynced = true;
  }

  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;

  return {
    exists: true,
    claimsSynced,
    account: {
      uid: accountDoc.uid,
      email: accountDoc.email,
      name: accountDoc.name,
      dept: accountDoc.dept,
      jobTitle: accountDoc.jobTitle || '',
      globalStatus: accountDoc.globalStatus,
      isSuperAdmin: Boolean(accountDoc.isSuperAdmin || isBootstrapSuperAdminEmail(accountDoc.email)),
      claimsVersion: expectedVersion,
      apps: appId
        ? (accountDoc.apps?.[appId] ? { [appId]: accountDoc.apps[appId] } : {})
        : (accountDoc.apps || {}),
    },
    appConfig: appId ? (appsMap[appId] || null) : null,
    apps: appId ? undefined : Object.values(appsMap),
  };
});

// ---------------------------------------------------------------------------
// 帳號清單查詢（支援 mode: 'app' | 'hub'）
// ---------------------------------------------------------------------------

exports.accounts_list = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const mode = request.data?.mode === 'hub' ? 'hub' : 'app';
  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;

  if (mode === 'hub') {
    if (!canViewHub(actor)) {
      throw new HttpsError('permission-denied', '僅校級超級管理員可檢視全校帳號清單');
    }
    const snap = await db.collection('accounts').get();
    const accounts = snap.docs
      .map((d) => projectAccountForCaller({ uid: d.id, ...d.data() }, { mode: 'hub' }))
      .sort((a, b) => a.email.localeCompare(b.email));
    return {
      mode: 'hub',
      canManage: canManageHub(actor),
      apps: Object.values(appsMap),
      accounts,
    };
  }

  if (!appId || !appsMap[appId]) {
    throw new HttpsError('invalid-argument', '請指定有效的系統代碼');
  }
  if (!canViewAppAccounts(actor, appId)) {
    throw new HttpsError('permission-denied', '沒有檢視此系統帳號清單的權限');
  }

  const snap = await db.collection('accounts').get();
  const accounts = [];
  snap.docs.forEach((d) => {
    const data = { uid: d.id, ...d.data() };
    // 只回傳與此系統有權限關聯的人員（含曾設定過但已停權者，以便重新啟用）
    if (data.apps && data.apps[appId]) {
      accounts.push(projectAccountForCaller(data, { mode: 'app', appId }));
    }
  });
  accounts.sort((a, b) => a.email.localeCompare(b.email));

  return {
    mode: 'app',
    appId,
    canManage: canManageAppAccounts(actor, appId),
    isSuperAdmin: actor.isSuperAdmin,
    appConfig: appsMap[appId],
    accounts,
  };
});

// ---------------------------------------------------------------------------
// 建立帳號或為既有全校帳號附加指定系統權限
// ---------------------------------------------------------------------------

exports.accounts_create = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;
  const appConfig = appId ? appsMap[appId] : null;
  if (appId && !appConfig) throw new HttpsError('invalid-argument', '找不到指定的系統設定');

  const permCheck = assertCanMutateAccount({ actor, action: 'create', appId, appConfig });
  if (!permCheck.allowed) throw new HttpsError('permission-denied', permCheck.error);

  const profileVal = validateProfileFields(request.data, { requireEmail: true });
  if (!profileVal.valid) throw new HttpsError('invalid-argument', profileVal.error);

  let appAccessVal = null;
  if (appId) {
    appAccessVal = validateAppAccessFields(request.data, appConfig);
    if (!appAccessVal.valid) throw new HttpsError('invalid-argument', appAccessVal.error);
  }

  const auth = getAuth();
  const now = new Date().toISOString();
  const email = profileVal.value.email;

  // 檢查是否已有全校帳號（允許跨系統直接附加權限，免重複建帳）
  const existingDoc = await findAccountByEmail(db, email);
  if (existingDoc) {
    if (!appId) {
      throw new HttpsError('already-exists', '此 Email 已存在於全校帳號名單中');
    }
    if (existingDoc.apps?.[appId]?.status === 'active') {
      throw new HttpsError('already-exists', '此帳號已具備本系統權限，請改用編輯功能調整');
    }
    const targetCheck = assertCanMutateAccount({
      actor,
      action: 'update',
      appId,
      targetUid: existingDoc.uid,
      targetAccount: existingDoc,
      appConfig,
    });
    if (!targetCheck.allowed) throw new HttpsError('permission-denied', targetCheck.error);

    const nextVersion = (existingDoc.claimsVersion || 1) + 1;
    const nextApps = {
      ...(existingDoc.apps || {}),
      [appId]: {
        status: 'active',
        role: appAccessVal.value.role,
        modules: appAccessVal.value.modules,
        updatedAt: now,
        updatedBy: actor.uid,
      },
    };
    const nextDoc = {
      ...existingDoc,
      claimsVersion: nextVersion,
      apps: nextApps,
      updatedAt: now,
      updatedBy: actor.uid,
    };

    await db.collection('accounts').doc(existingDoc.uid).set(
      { apps: nextApps, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid },
      { merge: true },
    );
    await syncClaims(existingDoc.uid, nextDoc, appsMap);
    await writeLog(db, {
      action: 'attach-app',
      scope: `app:${appId}`,
      targetUid: existingDoc.uid,
      targetEmail: email,
      actorUid: actor.uid,
      actorEmail: actor.email,
      before: existingDoc.apps?.[appId] || null,
      after: nextApps[appId],
    });
    return { uid: existingDoc.uid, attachedExisting: true };
  }

  // 建立新的 Firebase Auth 帳號（無密碼，純 Google 登入）
  let userRecord;
  try {
    userRecord = await auth.createUser({
      email,
      emailVerified: true,
      displayName: profileVal.value.name,
    });
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      // Auth 已有舊紀錄但 ltps-accounts 尚未建檔時，沿用其 UID
      userRecord = await auth.getUserByEmail(email);
    } else {
      throw new HttpsError('internal', '建立 Firebase Auth 帳號失敗，請稍後再試');
    }
  }

  const appsField = {};
  if (appId && appAccessVal) {
    appsField[appId] = {
      status: 'active',
      role: appAccessVal.value.role,
      modules: appAccessVal.value.modules,
      updatedAt: now,
      updatedBy: actor.uid,
    };
  }

  const newDoc = {
    uid: userRecord.uid,
    email,
    name: profileVal.value.name,
    dept: profileVal.value.dept,
    jobTitle: profileVal.value.jobTitle,
    globalStatus: 'active',
    isSuperAdmin: isBootstrapSuperAdminEmail(email),
    claimsVersion: 1,
    apps: appsField,
    createdAt: now,
    createdBy: actor.uid,
    updatedAt: now,
    updatedBy: actor.uid,
  };

  await db.collection('accounts').doc(userRecord.uid).set(newDoc);
  await syncClaims(userRecord.uid, newDoc, appsMap);
  await writeLog(db, {
    action: 'create',
    scope: appId ? `app:${appId}` : 'global',
    targetUid: userRecord.uid,
    targetEmail: email,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: null,
    after: newDoc,
  });

  return { uid: userRecord.uid, attachedExisting: false };
});

// ---------------------------------------------------------------------------
// 更新帳號基本資料與指定系統權限
// ---------------------------------------------------------------------------

exports.accounts_update = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const uid = typeof request.data?.uid === 'string' ? request.data.uid.trim() : '';
  if (!uid) throw new HttpsError('invalid-argument', '缺少帳號識別碼');

  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;
  const appConfig = appId ? appsMap[appId] : null;
  if (appId && !appConfig) throw new HttpsError('invalid-argument', '找不到指定的系統設定');

  const targetRef = db.collection('accounts').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', '找不到此帳號');
  const before = { uid: targetSnap.id, ...targetSnap.data() };

  const profileVal = validateProfileFields(request.data, { requireEmail: false });
  if (!profileVal.valid) throw new HttpsError('invalid-argument', profileVal.error);

  let appAccessVal = null;
  if (appId) {
    appAccessVal = validateAppAccessFields(request.data, appConfig);
    if (!appAccessVal.valid) throw new HttpsError('invalid-argument', appAccessVal.error);
  }

  const permCheck = assertCanMutateAccount({
    actor,
    action: 'update',
    appId,
    targetUid: uid,
    targetAccount: before,
    nextRole: appAccessVal?.value.role ?? null,
    appConfig,
  });
  if (!permCheck.allowed) throw new HttpsError('permission-denied', permCheck.error);

  const now = new Date().toISOString();
  const nextVersion = (before.claimsVersion || 1) + 1;
  const nextApps = { ...(before.apps || {}) };

  if (appId && appAccessVal) {
    const prevApp = nextApps[appId] || { status: 'active' };
    nextApps[appId] = {
      status: prevApp.status || 'active',
      role: appAccessVal.value.role,
      modules: appAccessVal.value.modules,
      updatedAt: now,
      updatedBy: actor.uid,
    };
  }

  const patch = {
    name: profileVal.value.name,
    dept: profileVal.value.dept,
    jobTitle: profileVal.value.jobTitle,
    apps: nextApps,
    claimsVersion: nextVersion,
    updatedAt: now,
    updatedBy: actor.uid,
  };

  const after = { ...before, ...patch };
  await targetRef.set(patch, { merge: true });
  await syncClaims(uid, after, appsMap);
  await writeLog(db, {
    action: 'update',
    scope: appId ? `app:${appId}` : 'global',
    targetUid: uid,
    targetEmail: before.email,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: appId ? { name: before.name, dept: before.dept, jobTitle: before.jobTitle, app: before.apps?.[appId] || null } : before,
    after: appId ? { name: after.name, dept: after.dept, jobTitle: after.jobTitle, app: after.apps?.[appId] || null } : after,
  });

  return { uid };
});

// ---------------------------------------------------------------------------
// 單一系統停權／重新啟用（不影響該帳號在其他系統的權限）
// ---------------------------------------------------------------------------

exports.accounts_setAppStatus = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const uid = typeof request.data?.uid === 'string' ? request.data.uid.trim() : '';
  const appId = typeof request.data?.appId === 'string' ? request.data.appId.trim() : '';
  const statusVal = validateStatus(request.data?.status);
  if (!uid || !appId || !appsMap[appId]) throw new HttpsError('invalid-argument', '缺少帳號識別碼或有效的系統代碼');
  if (!statusVal.valid) throw new HttpsError('invalid-argument', statusVal.error);

  const targetRef = db.collection('accounts').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', '找不到此帳號');
  const before = { uid: targetSnap.id, ...targetSnap.data() };

  const permCheck = assertCanMutateAccount({
    actor,
    action: 'setAppStatus',
    appId,
    targetUid: uid,
    targetAccount: before,
    nextAppStatus: statusVal.value,
    appConfig: appsMap[appId],
  });
  if (!permCheck.allowed) throw new HttpsError('permission-denied', permCheck.error);

  const prevApp = before.apps?.[appId];
  if (!prevApp) throw new HttpsError('failed-precondition', '此帳號尚未設定本系統權限');

  const now = new Date().toISOString();
  const nextVersion = (before.claimsVersion || 1) + 1;
  const nextApps = {
    ...(before.apps || {}),
    [appId]: {
      ...prevApp,
      status: statusVal.value,
      statusChangedAt: now,
      statusChangedBy: actor.uid,
    },
  };
  const after = { ...before, apps: nextApps, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid };

  await targetRef.set(
    { apps: nextApps, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid },
    { merge: true },
  );
  await syncClaims(uid, after, appsMap);
  await writeLog(db, {
    action: statusVal.value === 'disabled' ? 'app-disable' : 'app-reactivate',
    scope: `app:${appId}`,
    targetUid: uid,
    targetEmail: before.email,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: prevApp,
    after: nextApps[appId],
  });

  return { uid, appId, status: statusVal.value };
});

// ---------------------------------------------------------------------------
// 全校停用／重新啟用（僅校級超級管理員：離職／調校一鍵撤權）
// ---------------------------------------------------------------------------

exports.accounts_setGlobalStatus = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const uid = typeof request.data?.uid === 'string' ? request.data.uid.trim() : '';
  const statusVal = validateStatus(request.data?.status);
  if (!uid) throw new HttpsError('invalid-argument', '缺少帳號識別碼');
  if (!statusVal.valid) throw new HttpsError('invalid-argument', statusVal.error);

  const targetRef = db.collection('accounts').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', '找不到此帳號');
  const before = { uid: targetSnap.id, ...targetSnap.data() };

  const permCheck = assertCanMutateAccount({
    actor,
    action: 'setGlobalStatus',
    targetUid: uid,
    targetAccount: before,
    nextGlobalStatus: statusVal.value,
  });
  if (!permCheck.allowed) throw new HttpsError('permission-denied', permCheck.error);

  const now = new Date().toISOString();
  const nextVersion = (before.claimsVersion || 1) + 1;
  const authDisabled = statusVal.value === 'disabled';

  // 先撤銷 Auth session，再寫入資料庫與空 Claims，避免停權空窗
  await getAuth().updateUser(uid, { disabled: authDisabled });
  if (authDisabled) await getAuth().revokeRefreshTokens(uid);

  const after = {
    ...before,
    globalStatus: statusVal.value,
    claimsVersion: nextVersion,
    statusChangedAt: now,
    statusChangedBy: actor.uid,
    updatedAt: now,
    updatedBy: actor.uid,
  };

  await targetRef.set({
    globalStatus: statusVal.value,
    claimsVersion: nextVersion,
    statusChangedAt: now,
    statusChangedBy: actor.uid,
    updatedAt: now,
    updatedBy: actor.uid,
  }, { merge: true });
  await syncClaims(uid, after, appsMap);
  await writeLog(db, {
    action: authDisabled ? 'global-disable' : 'global-reactivate',
    scope: 'global',
    targetUid: uid,
    targetEmail: before.email,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: { globalStatus: before.globalStatus },
    after: { globalStatus: statusVal.value },
  });

  return { uid, globalStatus: statusVal.value };
});

// ---------------------------------------------------------------------------
// 調整校級超級管理員身分（僅校級超級管理員）
// ---------------------------------------------------------------------------

exports.accounts_setSuperAdmin = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const uid = typeof request.data?.uid === 'string' ? request.data.uid.trim() : '';
  const isSuperAdmin = request.data?.isSuperAdmin;
  if (!uid || typeof isSuperAdmin !== 'boolean') {
    throw new HttpsError('invalid-argument', '請提供有效的帳號識別碼與超管旗標');
  }

  const targetRef = db.collection('accounts').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', '找不到此帳號');
  const before = { uid: targetSnap.id, ...targetSnap.data() };

  const permCheck = assertCanMutateAccount({
    actor,
    action: 'setSuperAdmin',
    targetUid: uid,
    targetAccount: before,
    nextIsSuperAdmin: isSuperAdmin,
  });
  if (!permCheck.allowed) throw new HttpsError('permission-denied', permCheck.error);

  const now = new Date().toISOString();
  const nextVersion = (before.claimsVersion || 1) + 1;
  const after = { ...before, isSuperAdmin, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid };

  await targetRef.set(
    { isSuperAdmin, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid },
    { merge: true },
  );
  await syncClaims(uid, after, appsMap);
  await writeLog(db, {
    action: isSuperAdmin ? 'grant-super-admin' : 'revoke-super-admin',
    scope: 'global',
    targetUid: uid,
    targetEmail: before.email,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: { isSuperAdmin: Boolean(before.isSuperAdmin) },
    after: { isSuperAdmin },
  });

  return { uid, isSuperAdmin };
});

// ---------------------------------------------------------------------------
// 批次匯入帳號（支援自動附加權限至已存在之全校帳號）
// ---------------------------------------------------------------------------

const MAX_IMPORT_ROWS = 200;

exports.accounts_import = onCall({ timeoutSeconds: 120 }, async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;
  const appConfig = appId ? appsMap[appId] : null;
  if (!appId || !appConfig) throw new HttpsError('invalid-argument', '批次匯入請指定有效的系統代碼');
  if (!canManageAppAccounts(actor, appId)) {
    throw new HttpsError('permission-denied', '僅校級超級管理員或本系統管理者可批次匯入帳號');
  }

  const { rows } = request.data || {};
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new HttpsError('invalid-argument', '請提供至少一筆帳號資料');
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new HttpsError('invalid-argument', `單次匯入最多 ${MAX_IMPORT_ROWS} 筆，請分批匯入`);
  }

  const auth = getAuth();
  const now = new Date().toISOString();
  const results = [];

  for (let i = 0; i < rows.length; i += 1) {
    const rowNumber = i + 2;
    const normalized = normalizeImportRow(rows[i], appConfig);
    const profileVal = validateProfileFields(normalized, { requireEmail: true });
    if (!profileVal.valid) {
      results.push({ row: rowNumber, name: normalized.name, email: normalized.email, ok: false, error: profileVal.error });
      continue;
    }
    const appAccessVal = validateAppAccessFields(normalized, appConfig);
    if (!appAccessVal.valid) {
      results.push({ row: rowNumber, name: normalized.name, email: normalized.email, ok: false, error: appAccessVal.error });
      continue;
    }

    const email = profileVal.value.email;
    const existingDoc = await findAccountByEmail(db, email);

    if (existingDoc) {
      if (existingDoc.apps?.[appId]?.status === 'active') {
        results.push({ row: rowNumber, name: profileVal.value.name, email, ok: false, error: '此 Email 在本系統已有啟用帳號' });
        continue;
      }
      const targetCheck = assertCanMutateAccount({
        actor,
        action: 'update',
        appId,
        targetUid: existingDoc.uid,
        targetAccount: existingDoc,
        appConfig,
      });
      if (!targetCheck.allowed) {
        results.push({ row: rowNumber, name: profileVal.value.name, email, ok: false, error: targetCheck.error });
        continue;
      }

      const nextVersion = (existingDoc.claimsVersion || 1) + 1;
      const nextApps = {
        ...(existingDoc.apps || {}),
        [appId]: {
          status: 'active',
          role: appAccessVal.value.role,
          modules: appAccessVal.value.modules,
          updatedAt: now,
          updatedBy: actor.uid,
        },
      };
      const nextDoc = { ...existingDoc, apps: nextApps, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid };
      await db.collection('accounts').doc(existingDoc.uid).set(
        { apps: nextApps, claimsVersion: nextVersion, updatedAt: now, updatedBy: actor.uid },
        { merge: true },
      );
      await syncClaims(existingDoc.uid, nextDoc, appsMap);
      await writeLog(db, {
        action: 'import-attach-app',
        scope: `app:${appId}`,
        targetUid: existingDoc.uid,
        targetEmail: email,
        actorUid: actor.uid,
        actorEmail: actor.email,
        before: existingDoc.apps?.[appId] || null,
        after: nextApps[appId],
      });
      results.push({ row: rowNumber, name: profileVal.value.name, email, ok: true, uid: existingDoc.uid, attachedExisting: true });
      continue;
    }

    let userRecord;
    try {
      userRecord = await auth.createUser({
        email,
        emailVerified: true,
        displayName: profileVal.value.name,
      });
    } catch (err) {
      if (err.code === 'auth/email-already-exists') {
        userRecord = await auth.getUserByEmail(email);
      } else {
        results.push({ row: rowNumber, name: profileVal.value.name, email, ok: false, error: '建立帳號失敗，請稍後再試' });
        continue;
      }
    }

    const newDoc = {
      uid: userRecord.uid,
      email,
      name: profileVal.value.name,
      dept: profileVal.value.dept,
      jobTitle: profileVal.value.jobTitle,
      globalStatus: 'active',
      isSuperAdmin: isBootstrapSuperAdminEmail(email),
      claimsVersion: 1,
      apps: {
        [appId]: {
          status: 'active',
          role: appAccessVal.value.role,
          modules: appAccessVal.value.modules,
          updatedAt: now,
          updatedBy: actor.uid,
        },
      },
      createdAt: now,
      createdBy: actor.uid,
      updatedAt: now,
      updatedBy: actor.uid,
    };

    await db.collection('accounts').doc(userRecord.uid).set(newDoc);
    await syncClaims(userRecord.uid, newDoc, appsMap);
    await writeLog(db, {
      action: 'import-create',
      scope: `app:${appId}`,
      targetUid: userRecord.uid,
      targetEmail: email,
      actorUid: actor.uid,
      actorEmail: actor.email,
      before: null,
      after: newDoc,
    });
    results.push({ row: rowNumber, name: profileVal.value.name, email, ok: true, uid: userRecord.uid, attachedExisting: false });
  }

  return { results };
});

// ---------------------------------------------------------------------------
// 系統註冊表管理（僅校級超級管理員可寫入）
// ---------------------------------------------------------------------------

exports.accounts_listApps = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  await requireActor(request, db, appsMap);
  return { apps: Object.values(appsMap) };
});

exports.accounts_upsertApp = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);
  if (!canManageHub(actor)) {
    throw new HttpsError('permission-denied', '僅校級超級管理員可管理系統註冊表');
  }

  const validation = validateAppDefinition(request.data);
  if (!validation.valid) throw new HttpsError('invalid-argument', validation.error);

  const now = new Date().toISOString();
  const appDef = {
    ...validation.value,
    updatedAt: now,
    updatedBy: actor.uid,
  };
  await db.collection('apps').doc(appDef.id).set(appDef, { merge: true });
  await writeLog(db, {
    action: 'upsert-app',
    scope: 'global',
    targetUid: null,
    targetEmail: null,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: appsMap[appDef.id] || null,
    after: appDef,
  });

  return { app: appDef };
});

exports.accounts_deleteApp = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const check = assertCanDeleteApp({ actor, appId: request.data?.appId });
  if (!check.allowed) {
    throw new HttpsError(
      canManageHub(actor) ? 'invalid-argument' : 'permission-denied',
      check.error,
    );
  }
  const targetAppId = check.appId;

  const appRef = db.collection('apps').doc(targetAppId);
  const appSnap = await appRef.get();
  if (!appSnap.exists) {
    throw new HttpsError('not-found', `找不到自訂系統「${targetAppId}」`);
  }
  const beforeApp = { id: appSnap.id, ...appSnap.data() };

  // 刪除 Firestore 系統註冊表文件
  await appRef.delete();

  // 同步清理所有教職員帳號中殘留的該系統權限標籤並刷新 Custom Claims
  const nextAppsMap = { ...appsMap };
  delete nextAppsMap[targetAppId];

  const accountsSnap = await db.collection('accounts').get();
  const now = new Date().toISOString();
  let cleanedAccounts = 0;

  for (const docSnap of accountsSnap.docs) {
    const acc = { uid: docSnap.id, ...docSnap.data() };
    if (!acc.apps || !Object.prototype.hasOwnProperty.call(acc.apps, targetAppId)) {
      continue;
    }
    const nextApps = { ...acc.apps };
    delete nextApps[targetAppId];
    const nextVersion = (acc.claimsVersion || 1) + 1;
    const nextDoc = {
      ...acc,
      apps: nextApps,
      claimsVersion: nextVersion,
      updatedAt: now,
      updatedBy: actor.uid,
    };

    await docSnap.ref.update({
      apps: nextApps,
      claimsVersion: nextVersion,
      updatedAt: now,
      updatedBy: actor.uid,
    });
    await syncClaims(acc.uid, nextDoc, nextAppsMap).catch(() => {});
    cleanedAccounts += 1;
  }

  await writeLog(db, {
    action: 'delete-app',
    scope: 'global',
    targetUid: null,
    targetEmail: null,
    actorUid: actor.uid,
    actorEmail: actor.email,
    before: beforeApp,
    after: { deleted: true, appId: targetAppId, cleanedAccounts },
  });

  return { appId: targetAppId, deleted: true, cleanedAccounts };
});

// ---------------------------------------------------------------------------
// 稽核紀錄查詢
// ---------------------------------------------------------------------------

exports.accounts_listLogs = onCall(async (request) => {
  const db = getAccountsDb();
  const appsMap = await loadAppsMap(db);
  const actor = await requireActor(request, db, appsMap);

  const appId = typeof request.data?.appId === 'string' && request.data.appId.trim()
    ? request.data.appId.trim()
    : null;
  const limit = Math.min(Math.max(Number(request.data?.limit) || 50, 1), 200);

  let query = db.collection('accountLogs');
  if (appId) {
    if (!canViewAppAccounts(actor, appId)) {
      throw new HttpsError('permission-denied', '沒有檢視此系統稽核紀錄的權限');
    }
    query = query.where('scope', '==', `app:${appId}`).orderBy('createdAt', 'desc').limit(limit);
  } else {
    if (!canViewHub(actor)) {
      throw new HttpsError('permission-denied', '僅校級超級管理員可檢視全校稽核紀錄');
    }
    query = query.orderBy('createdAt', 'desc').limit(limit);
  }

  const snap = await query.get();
  return {
    logs: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
});

// ---------------------------------------------------------------------------
// 方案 B 跨專案 SSO：簽發目標 Firebase 專案的 Custom Token（含該專案專屬 Claims）
// ---------------------------------------------------------------------------

exports.accounts_issueAppToken = onCall(
  { secrets: [appServiceAccountsSecret] },
  async (request) => {
    const callerUid = request.auth?.uid;
    const callerEmail = request.auth?.token?.email || '';
    if (!callerUid) throw new HttpsError('unauthenticated', '請先登入校級帳號');

    const appId = typeof request.data?.appId === 'string' ? request.data.appId.trim() : '';
    if (!appId) throw new HttpsError('invalid-argument', '請指定目標系統代碼（appId）');

    const db = getAccountsDb();
    const appsMap = await loadAppsMap(db);

    const snap = await db.collection('accounts').doc(callerUid).get();
    let accountDoc = snap.exists ? { uid: snap.id, ...snap.data() } : null;
    if (!accountDoc && isBootstrapSuperAdminEmail(callerEmail)) {
      accountDoc = await ensureBootstrapAccount(db, callerUid, callerEmail, appsMap);
    }

    const eligibility = evaluateAppTokenEligibility({ accountDoc, appId, appsMap });
    if (!eligibility.allowed) {
      throw new HttpsError('permission-denied', eligibility.error);
    }

    const claims = buildProjectScopedClaims({
      accountDoc,
      targetProjectId: eligibility.targetProjectId,
      appsMap,
    });

    let serviceAccountsMap;
    try {
      serviceAccountsMap = parseServiceAccountsMap(appServiceAccountsSecret.value());
    } catch (err) {
      throw new HttpsError('failed-precondition', err.message);
    }

    const targetAuth = getTargetProjectAuth(eligibility.targetProjectId, serviceAccountsMap);
    const customToken = await targetAuth.createCustomToken(eligibility.targetUid, claims);

    return {
      customToken,
      targetProjectId: eligibility.targetProjectId,
      uid: eligibility.targetUid,
      claims,
      appConfig: eligibility.appConfig,
      account: {
        uid: accountDoc.uid,
        email: accountDoc.email,
        name: accountDoc.name,
        dept: accountDoc.dept,
        jobTitle: accountDoc.jobTitle || '',
        globalStatus: accountDoc.globalStatus,
        isSuperAdmin: Boolean(accountDoc.isSuperAdmin || isBootstrapSuperAdminEmail(accountDoc.email)),
        claimsVersion: accountDoc.claimsVersion || 1,
        apps: accountDoc.apps || {},
      },
    };
  },
);

