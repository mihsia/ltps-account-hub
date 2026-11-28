const { DEFAULT_APPS, isBootstrapSuperAdminEmail } = require('./config.cjs');

const MAX_CLAIMS_BYTES = 1000;

const FALLBACK_ROLE_SHORT_CODE = {
  admin: 'a',
  editor: 'e',
  user: 'u',
  viewer: 'v',
};

function getAppConfig(appsMap, appId) {
  return (appsMap && appsMap[appId]) || DEFAULT_APPS[appId] || null;
}

function resolveRoleShortCode(appConfig, roleKey) {
  const roleDef = appConfig?.roles?.find((r) => r.key === roleKey);
  if (roleDef?.shortCode) return roleDef.shortCode;
  return FALLBACK_ROLE_SHORT_CODE[roleKey] || roleKey;
}

function isRoleAdmin(appConfig, roleKey) {
  const roleDef = appConfig?.roles?.find((r) => r.key === roleKey);
  if (roleDef) return Boolean(roleDef.isAdmin);
  return roleKey === 'admin';
}

function resolveModuleShortCode(appConfig, moduleKey) {
  const modDef = appConfig?.modules?.find((m) => m.key === moduleKey);
  return modDef?.shortCode || moduleKey;
}

function measureClaimsBytes(claims) {
  return Buffer.byteLength(JSON.stringify(claims), 'utf8');
}

/**
 * 將 Firestore `/accounts/{uid}` 文件編碼成精簡的 Firebase Auth Custom Claims。
 *
 * 結構：
 * {
 *   g: 1 | 0,           // globalStatus === 'active' ? 1 : 0
 *   sa: 1 | 0,          // isSuperAdmin ? 1 : 0
 *   v: number,          // claimsVersion（前端偵測變動自動 getIdToken(true)）
 *   apps: {
 *     finance: { r: 'e', m: ['bs', 'bg'] },
 *     patrol:  { r: 'u' }
 *   }
 * }
 */
function buildCustomClaims(accountDoc, appsMap = DEFAULT_APPS) {
  const isBootstrap = isBootstrapSuperAdminEmail(accountDoc?.email);
  const globalActive = isBootstrap || accountDoc?.globalStatus === 'active';
  const superAdmin = isBootstrap || Boolean(accountDoc?.isSuperAdmin);
  const version = Number.isInteger(accountDoc?.claimsVersion) && accountDoc.claimsVersion >= 1
    ? accountDoc.claimsVersion
    : 1;

  const appsClaim = {};
  if (globalActive && accountDoc?.apps && typeof accountDoc.apps === 'object') {
    for (const [appId, access] of Object.entries(accountDoc.apps)) {
      if (!access || access.status !== 'active' || !access.role) continue;
      const appConfig = getAppConfig(appsMap, appId);
      const roleShort = resolveRoleShortCode(appConfig, access.role);
      const entry = { r: roleShort };

      if (!isRoleAdmin(appConfig, access.role) && Array.isArray(access.modules) && access.modules.length > 0) {
        const encodedModules = [...new Set(
          access.modules.map((key) => resolveModuleShortCode(appConfig, key)),
        )];
        if (encodedModules.length > 0) entry.m = encodedModules;
      }

      appsClaim[appId] = entry;
    }
  }

  const claims = {
    g: globalActive ? 1 : 0,
    sa: globalActive && superAdmin ? 1 : 0,
    v: version,
    apps: appsClaim,
  };

  const bytes = measureClaimsBytes(claims);
  if (bytes > MAX_CLAIMS_BYTES) {
    throw new Error(`Custom Claims 大小超出 Firebase 1000 bytes 上限（目前 ${bytes} bytes），請減少單一帳號的模組授權數量。`);
  }

  return claims;
}

module.exports = {
  MAX_CLAIMS_BYTES,
  buildCustomClaims,
  measureClaimsBytes,
  resolveRoleShortCode,
  resolveModuleShortCode,
  isRoleAdmin,
};
