const { DEFAULT_APPS, isBootstrapSuperAdminEmail } = require('./config.cjs');
const { isRoleAdmin } = require('./claims.cjs');

/**
 * 解析呼叫者的校級與各系統管理權限上下文。
 */
function resolveActorContext({ uid, email, accountDoc, appsMap = DEFAULT_APPS }) {
  const isBootstrap = isBootstrapSuperAdminEmail(email || accountDoc?.email);
  const globalActive = isBootstrap || accountDoc?.globalStatus === 'active';

  if (!uid || !globalActive) {
    return {
      uid: uid || '',
      email: (email || accountDoc?.email || '').toLowerCase(),
      globalActive: false,
      isSuperAdmin: false,
      isBootstrap: false,
      adminApps: [],
      viewerApps: [],
      accountDoc: accountDoc || null,
    };
  }

  const isSuperAdmin = isBootstrap || Boolean(accountDoc?.isSuperAdmin);
  const adminApps = [];
  const viewerApps = [];

  const apps = accountDoc?.apps && typeof accountDoc.apps === 'object' ? accountDoc.apps : {};
  for (const [appId, access] of Object.entries(apps)) {
    if (!access || access.status !== 'active') continue;
    const appConfig = (appsMap && appsMap[appId]) || DEFAULT_APPS[appId] || null;
    if (isRoleAdmin(appConfig, access.role)) {
      adminApps.push(appId);
      viewerApps.push(appId);
      continue;
    }
    const viewerModules = Array.isArray(appConfig?.accountViewerModules) ? appConfig.accountViewerModules : [];
    const userModules = Array.isArray(access.modules) ? access.modules : [];
    if (viewerModules.some((m) => userModules.includes(m))) {
      viewerApps.push(appId);
    }
  }

  return {
    uid,
    email: (email || accountDoc?.email || '').toLowerCase(),
    globalActive: true,
    isSuperAdmin,
    isBootstrap,
    adminApps,
    viewerApps,
    accountDoc: accountDoc || null,
  };
}

function canViewHub(actor) {
  return Boolean(actor?.globalActive && actor?.isSuperAdmin);
}

function canManageHub(actor) {
  return Boolean(actor?.globalActive && actor?.isSuperAdmin);
}

function canViewAppAccounts(actor, appId) {
  if (!actor?.globalActive || !appId) return false;
  return actor.isSuperAdmin || actor.viewerApps.includes(appId);
}

function canManageAppAccounts(actor, appId) {
  if (!actor?.globalActive || !appId) return false;
  return actor.isSuperAdmin || actor.adminApps.includes(appId);
}

/**
 * 雙層管理員異動保護：驗證呼叫者對目標帳號的異動是否合法。
 * 回傳 { allowed: boolean, error: string | null }
 */
function assertCanMutateAccount({
  actor,
  action, // 'create' | 'update' | 'setAppStatus' | 'setGlobalStatus' | 'setSuperAdmin'
  appId = null,
  targetUid = null,
  targetAccount = null,
  nextRole = null,
  nextAppStatus = null,
  nextGlobalStatus = null,
  nextIsSuperAdmin = null,
  appConfig = null,
}) {
  if (!actor?.globalActive) {
    return { allowed: false, error: '此帳號尚未啟用或已全校停用' };
  }

  const targetIsBootstrap = isBootstrapSuperAdminEmail(targetAccount?.email);
  const targetIsSuperAdmin = targetIsBootstrap || Boolean(targetAccount?.isSuperAdmin);
  const isSelf = Boolean(targetUid && targetUid === actor.uid);

  if (action === 'setGlobalStatus') {
    if (!canManageHub(actor)) {
      return { allowed: false, error: '僅校級超級管理員可執行全校停用或啟用' };
    }
    if (targetIsBootstrap && nextGlobalStatus === 'disabled') {
      return { allowed: false, error: '系統啟動超級管理員不可被停用' };
    }
    if (isSelf && nextGlobalStatus === 'disabled') {
      return { allowed: false, error: '無法停用自己的帳號，請由其他校級超級管理員操作' };
    }
    return { allowed: true, error: null };
  }

  if (action === 'setSuperAdmin') {
    if (!canManageHub(actor)) {
      return { allowed: false, error: '僅校級超級管理員可調整校級超管權限' };
    }
    if (targetIsBootstrap && nextIsSuperAdmin === false) {
      return { allowed: false, error: '系統啟動超級管理員不可移除超管身分' };
    }
    if (isSelf && nextIsSuperAdmin === false) {
      return { allowed: false, error: '無法移除自己的校級超級管理員身分，請由其他超管操作' };
    }
    return { allowed: true, error: null };
  }

  // 以下屬於全校或單一系統範圍操作
  if (appId) {
    if (!canManageAppAccounts(actor, appId)) {
      return { allowed: false, error: '僅校級超級管理員或本系統管理者可管理帳號' };
    }
  } else if (!canManageHub(actor)) {
    return { allowed: false, error: '僅校級超級管理員可進行全校帳號管理' };
  }

  // 單一系統管理員不可修改校級超級管理員的帳號或停用其權限
  if (!actor.isSuperAdmin && targetIsSuperAdmin) {
    return { allowed: false, error: '系統管理者無法修改校級超級管理員帳號' };
  }

  if (action === 'update' && isSelf && appId && nextRole != null) {
    if (!actor.isSuperAdmin && !isRoleAdmin(appConfig, nextRole)) {
      return { allowed: false, error: '無法移除自己在本系統的管理者權限，請由其他管理者操作' };
    }
  }

  if (action === 'setAppStatus' && nextAppStatus === 'disabled') {
    if (targetIsBootstrap) {
      return { allowed: false, error: '系統啟動超級管理員不可被停權' };
    }
    if (isSelf) {
      return { allowed: false, error: '無法停用自己在本系統的權限，請由其他管理者操作' };
    }
  }

  return { allowed: true, error: null };
}

/**
 * 依呼叫模式裁切回傳給前端的帳號資料：
 * - mode === 'hub'（僅超管）：回傳全校主檔與全部系統權限
 * - mode === 'app'：僅回傳基本校內識別欄位與該 appId 的權限，不洩漏其他系統權限
 */
function projectAccountForCaller(accountDoc, { mode = 'app', appId = null }) {
  const base = {
    uid: accountDoc.uid,
    email: accountDoc.email,
    name: accountDoc.name || '',
    dept: accountDoc.dept || '',
    jobTitle: accountDoc.jobTitle || '',
    globalStatus: accountDoc.globalStatus || 'active',
    isSuperAdmin: Boolean(accountDoc.isSuperAdmin || isBootstrapSuperAdminEmail(accountDoc.email)),
    isBootstrap: isBootstrapSuperAdminEmail(accountDoc.email),
    claimsVersion: accountDoc.claimsVersion || 1,
    createdAt: accountDoc.createdAt || null,
    updatedAt: accountDoc.updatedAt || null,
  };

  if (mode === 'hub') {
    return {
      ...base,
      apps: accountDoc.apps || {},
    };
  }

  const appAccess = (appId && accountDoc.apps && accountDoc.apps[appId]) || null;
  return {
    ...base,
    appAccess,
  };
}

/**
 * 驗證呼叫者是否可刪除指定的自訂系統（僅限校級超級管理員，且禁止刪除內建核心系統）。
 */
function assertCanDeleteApp({ actor, appId, defaultApps = DEFAULT_APPS }) {
  if (!canManageHub(actor)) {
    return { allowed: false, error: '僅校級超級管理員可刪除已註冊系統' };
  }
  const normalized = typeof appId === 'string' ? appId.trim().toLowerCase() : '';
  if (!normalized || !/^[a-z0-9][a-z0-9-_]{1,31}$/.test(normalized)) {
    return { allowed: false, error: '無效的系統代碼（appId）' };
  }
  if (defaultApps && Object.prototype.hasOwnProperty.call(defaultApps, normalized)) {
    return { allowed: false, error: `內建核心系統「${normalized}」受保護，無法刪除` };
  }
  return { allowed: true, error: null, appId: normalized };
}

module.exports = {
  resolveActorContext,
  canViewHub,
  canManageHub,
  canViewAppAccounts,
  canManageAppAccounts,
  assertCanMutateAccount,
  assertCanDeleteApp,
  projectAccountForCaller,
};
