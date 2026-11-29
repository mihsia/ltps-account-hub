const {
  DEFAULT_EMAIL_DOMAIN,
  VALID_DEPTS,
  VALID_STATUSES,
  isBootstrapSuperAdminEmail,
} = require('./config.cjs');
const { isRoleAdmin } = require('./claims.cjs');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const APP_ID_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/;
const SHORT_CODE_PATTERN = /^[a-z0-9]{1,4}$/;

const invalid = (error) => ({ valid: false, error, value: null });

function validateProfileFields(input, { requireEmail = true } = {}) {
  const { name, email, dept, jobTitle } = input || {};

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName || trimmedName.length > 60) {
    return invalid('請輸入有效的姓名（1 至 60 字）');
  }

  let normalizedEmail = '';
  if (requireEmail) {
    normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 120) {
      return invalid('請輸入有效的 Email 帳號');
    }
  }

  const trimmedDept = typeof dept === 'string' ? dept.trim() : '';
  if (!VALID_DEPTS.includes(trimmedDept)) {
    return invalid(`請選擇有效的處室（${VALID_DEPTS.join('、')}）`);
  }

  const trimmedJobTitle = typeof jobTitle === 'string' ? jobTitle.trim() : '';
  if (trimmedJobTitle.length > 60) {
    return invalid('職稱長度不可超過 60 字');
  }

  return {
    valid: true,
    error: null,
    value: {
      name: trimmedName,
      ...(requireEmail ? { email: normalizedEmail } : {}),
      dept: trimmedDept,
      jobTitle: trimmedJobTitle,
    },
  };
}

function validateAppAccessFields(input, appConfig) {
  if (!appConfig) return invalid('找不到指定的系統設定');
  const { role, modules } = input || {};

  const roleDef = (appConfig.roles || []).find((r) => r.key === role);
  if (!roleDef) {
    const allowedLabels = (appConfig.roles || []).map((r) => r.label).join('、');
    return invalid(`請選擇有效的角色（${allowedLabels}）`);
  }

  let normalizedModules = [];
  if (!isRoleAdmin(appConfig, role) && roleDef.supportsModules) {
    if (!Array.isArray(modules)) return invalid('負責模組格式錯誤');
    const validModuleKeys = new Set((appConfig.modules || []).map((m) => m.key));
    const unknown = modules.find((k) => !validModuleKeys.has(k));
    if (unknown !== undefined) return invalid(`負責模組不存在：${unknown}`);
    normalizedModules = [...new Set(modules)];
  }

  return {
    valid: true,
    error: null,
    value: {
      role,
      modules: normalizedModules,
    },
  };
}

function validateStatus(status) {
  if (!VALID_STATUSES.includes(status)) {
    return invalid('帳號狀態不正確，必須為 active 或 disabled');
  }
  return { valid: true, error: null, value: status };
}

function validateAppDefinition(input) {
  const { id, name, shortName, description, url, targetProjectId, roles, modules, accountViewerModules } = input || {};

  const appId = typeof id === 'string' ? id.trim().toLowerCase() : '';
  if (!APP_ID_PATTERN.test(appId)) {
    return invalid('系統代碼格式錯誤（需小寫英文字母開頭，2~32 碼英數、底線或連字號）');
  }

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName || trimmedName.length > 80) return invalid('請輸入有效的系統名稱');

  const trimmedShort = typeof shortName === 'string' && shortName.trim() ? shortName.trim() : trimmedName;
  if (trimmedShort.length > 30) return invalid('系統簡稱不可超過 30 字');

  const trimmedProjectId = typeof targetProjectId === 'string' ? targetProjectId.trim().toLowerCase() : '';
  if (trimmedProjectId && !/^[a-z][a-z0-9-]{4,30}$/.test(trimmedProjectId)) {
    return invalid('目標 Firebase 專案 ID 格式不正確');
  }

  if (!Array.isArray(roles) || roles.length === 0) {
    return invalid('至少需要定義一個角色');
  }

  const roleKeys = new Set();
  const roleShortCodes = new Set();
  const normalizedRoles = [];
  for (const r of roles) {
    const key = typeof r?.key === 'string' ? r.key.trim() : '';
    const label = typeof r?.label === 'string' ? r.label.trim() : '';
    const shortCode = typeof r?.shortCode === 'string' ? r.shortCode.trim().toLowerCase() : '';
    if (!key || !label || !SHORT_CODE_PATTERN.test(shortCode)) {
      return invalid('角色定義不完整（需包含 key、label 與 1~4 碼短代碼）');
    }
    if (roleKeys.has(key) || roleShortCodes.has(shortCode)) {
      return invalid(`角色代碼或短代碼重複：${key}`);
    }
    roleKeys.add(key);
    roleShortCodes.add(shortCode);
    normalizedRoles.push({
      key,
      label,
      shortCode,
      isAdmin: Boolean(r.isAdmin),
      supportsModules: Boolean(r.supportsModules),
    });
  }

  const normalizedModules = [];
  if (Array.isArray(modules)) {
    const modKeys = new Set();
    const modShortCodes = new Set();
    for (const m of modules) {
      const key = typeof m?.key === 'string' ? m.key.trim() : '';
      const label = typeof m?.label === 'string' ? m.label.trim() : '';
      const shortCode = typeof m?.shortCode === 'string' ? m.shortCode.trim().toLowerCase() : '';
      const desc = typeof m?.desc === 'string' ? m.desc.trim() : '';
      if (!key || !label || !SHORT_CODE_PATTERN.test(shortCode)) {
        return invalid('模組定義不完整（需包含 key、label 與 1~4 碼短代碼）');
      }
      if (modKeys.has(key) || modShortCodes.has(shortCode)) {
        return invalid(`模組代碼或短代碼重複：${key}`);
      }
      modKeys.add(key);
      modShortCodes.add(shortCode);
      normalizedModules.push({ key, shortCode, label, desc });
    }
  }

  const validModSet = new Set(normalizedModules.map((m) => m.key));
  const viewerMods = Array.isArray(accountViewerModules)
    ? [...new Set(accountViewerModules.filter((k) => validModSet.has(k)))]
    : [];

  const trimmedUrl = typeof url === 'string' ? url.trim() : '';
  if (trimmedUrl) {
    if (trimmedUrl.length > 200) return invalid('系統網址不可超過 200 字元');
    let parsedUrl;
    try {
      parsedUrl = new URL(trimmedUrl);
    } catch {
      return invalid('系統網址格式不正確，請輸入完整的 https:// 網址');
    }
    const isHttps = parsedUrl.protocol === 'https:';
    const isLocalHttp =
      parsedUrl.protocol === 'http:' &&
      (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1');
    if (!isHttps && !isLocalHttp) {
      return invalid('系統網址僅允許使用 https:// 安全協定（或本機開發用 http://localhost）');
    }
  }

  return {
    valid: true,
    error: null,
    value: {
      id: appId,
      name: trimmedName,
      shortName: trimmedShort,
      description: typeof description === 'string' ? description.trim().slice(0, 200) : '',
      url: trimmedUrl,
      targetProjectId: trimmedProjectId,
      roles: normalizedRoles,
      modules: normalizedModules,
      accountViewerModules: viewerMods,
    },
  };
}

/**
 * 將匯入列（中文處室、中文角色、中文模組名稱、省略網域的帳號）標準化。
 */
function normalizeImportRow(raw, appConfig, defaultDomain = DEFAULT_EMAIL_DOMAIN) {
  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';

  const rawAccount = typeof raw?.account === 'string'
    ? raw.account.trim()
    : (typeof raw?.email === 'string' ? raw.email.trim() : '');
  const email = rawAccount
    ? (rawAccount.includes('@') ? rawAccount : `${rawAccount}${defaultDomain}`).toLowerCase()
    : '';

  const dept = typeof raw?.dept === 'string' ? raw.dept.trim() : '';
  const jobTitle = typeof raw?.jobTitle === 'string' ? raw.jobTitle.trim() : '';

  const rawRole = typeof raw?.role === 'string' ? raw.role.trim() : '';
  const roleLabelMap = Object.fromEntries(
    (appConfig?.roles || []).map((r) => [r.label, r.key]),
  );
  const role = roleLabelMap[rawRole] || rawRole.toLowerCase();

  const rawModules = typeof raw?.modules === 'string' ? raw.modules : '';
  const moduleLabelMap = Object.fromEntries(
    (appConfig?.modules || []).map((m) => [m.label, m.key]),
  );
  const modules = rawModules
    .split(/[、,，\s]+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => moduleLabelMap[p] || p);

  return { name, email, dept, jobTitle, role, modules };
}

/**
 * Firebase Auth Blocking Functions（beforeCreate / beforeSignIn）決策邏輯。
 * 回傳 null 表示放行，否則回傳繁體中文拒絕訊息。
 */
function describeSignInDenial(accountDoc, email) {
  if (isBootstrapSuperAdminEmail(email)) return null;
  if (!accountDoc) return '此帳號尚未建立，請聯絡系統管理員新增帳號後再登入。';
  if (accountDoc.globalStatus !== 'active') return '此帳號已全校停用，請聯絡系統管理員。';
  return null;
}

module.exports = {
  validateProfileFields,
  validateAppAccessFields,
  validateStatus,
  validateAppDefinition,
  normalizeImportRow,
  describeSignInDenial,
};
