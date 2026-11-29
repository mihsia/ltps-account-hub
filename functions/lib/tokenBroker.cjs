const { DEFAULT_APPS, isBootstrapSuperAdminEmail } = require('./config.cjs');
const { buildCustomClaims, isRoleAdmin } = require('./claims.cjs');

/**
 * 檢查帳號是否具備向目標系統簽發跨專案 Custom Token 的資格。
 * 回傳 { allowed: boolean, error: string | null, targetProjectId: string | null, targetUid: string | null }
 */
function evaluateAppTokenEligibility({ accountDoc, appId, appsMap = DEFAULT_APPS }) {
  const appConfig = (appsMap && appsMap[appId]) || DEFAULT_APPS[appId] || null;
  if (!appConfig) {
    return { allowed: false, error: `找不到系統代碼「${appId}」的註冊設定`, targetProjectId: null, targetUid: null };
  }

  const targetProjectId = typeof appConfig.targetProjectId === 'string' && appConfig.targetProjectId.trim()
    ? appConfig.targetProjectId.trim()
    : null;
  if (!targetProjectId) {
    return { allowed: false, error: `系統「${appConfig.name}」尚未設定目標 Firebase 專案（targetProjectId）`, targetProjectId: null, targetUid: null };
  }

  const isBootstrap = isBootstrapSuperAdminEmail(accountDoc?.email);
  const globalActive = isBootstrap || accountDoc?.globalStatus === 'active';
  if (!accountDoc || !globalActive) {
    return { allowed: false, error: '此帳號尚未啟用或已全校停用，請聯絡系統管理員。', targetProjectId, targetUid: null };
  }

  const isSuperAdmin = isBootstrap || Boolean(accountDoc.isSuperAdmin);
  const appAccess = accountDoc.apps?.[appId];
  const hasDirectAccess = appAccess?.status === 'active';

  // 特例相容：財務管理者也具備檢視校長儀表板（board）資格
  const financeAccess = accountDoc.apps?.finance;
  const isFinanceAdminForBoard = appId === 'board'
    && financeAccess?.status === 'active'
    && isRoleAdmin((appsMap && appsMap.finance) || DEFAULT_APPS.finance, financeAccess.role);

  // 全校統一入口（portal）：所有全校啟用中之教職員皆可登入，除非明確在 portal 被停用
  const isGlobalUserForPortal = appId === 'portal' && appAccess?.status !== 'disabled';

  if (!isSuperAdmin && !hasDirectAccess && !isFinanceAdminForBoard && !isGlobalUserForPortal) {
    const reason = appAccess?.status === 'disabled'
      ? `此帳號在「${appConfig.name}」的權限已停用，請聯絡系統管理員。`
      : `此帳號尚未開通「${appConfig.name}」使用權限，請聯絡系統管理員。`;
    return { allowed: false, error: reason, targetProjectId, targetUid: null };
  }

  const targetUid = (accountDoc.externalUids && accountDoc.externalUids[targetProjectId])
    || (accountDoc.externalUids && accountDoc.externalUids[appId])
    || accountDoc.uid;

  return {
    allowed: true,
    error: null,
    targetProjectId,
    targetUid,
    appConfig,
  };
}

/**
 * 僅編碼屬於同一 `targetProjectId` 的系統權限進目標專案的 Custom Token Claims，
 * 避免洩漏其他 Firebase 專案的系統權限，同時最大化 1,000 bytes 空間利用率。
 */
function buildProjectScopedClaims({ accountDoc, targetProjectId, appsMap = DEFAULT_APPS }) {
  const scopedApps = {};
  const allApps = accountDoc?.apps && typeof accountDoc.apps === 'object' ? accountDoc.apps : {};

  for (const [aid, access] of Object.entries(allApps)) {
    const cfg = (appsMap && appsMap[aid]) || DEFAULT_APPS[aid] || null;
    if (cfg?.targetProjectId === targetProjectId) {
      scopedApps[aid] = access;
    }
  }

  return buildCustomClaims({ ...accountDoc, apps: scopedApps }, appsMap);
}

/**
 * 解析儲存在 Firebase Functions Secret `APP_SERVICE_ACCOUNTS` 的 JSON 設定。
 * 格式：{ "<targetProjectId>": { "type": "service_account", "project_id": "...", "private_key": "...", "client_email": "..." } }
 */
function parseServiceAccountsMap(rawSecret) {
  if (!rawSecret || typeof rawSecret !== 'string' || !rawSecret.trim()) {
    return {};
  }
  let parsed;
  try {
    parsed = JSON.parse(rawSecret);
  } catch {
    throw new Error('APP_SERVICE_ACCOUNTS Secret JSON 格式錯誤，請確認為有效的 JSON 物件。');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('APP_SERVICE_ACCOUNTS 必須為以 targetProjectId 為鍵的 JSON 物件。');
  }
  return parsed;
}

module.exports = {
  evaluateAppTokenEligibility,
  buildProjectScopedClaims,
  parseServiceAccountsMap,
};
