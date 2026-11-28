import { DEFAULT_APPS } from './constants';
import type {
  AppDefinition,
  EvaluatedAppAccess,
  HubAccountRecord,
  HubCustomClaims,
} from './types';

const FALLBACK_SHORT_TO_ROLE: Record<string, string> = {
  a: 'admin',
  e: 'editor',
  u: 'user',
  v: 'viewer',
};

export function decodeRoleShortCode(shortCode: string | undefined, appConfig?: AppDefinition | null): string | null {
  if (!shortCode) return null;
  const matched = appConfig?.roles.find((r) => r.shortCode === shortCode || r.key === shortCode);
  if (matched) return matched.key;
  return FALLBACK_SHORT_TO_ROLE[shortCode] || shortCode;
}

export function decodeModuleShortCodes(
  shortCodes: string[] | undefined,
  appConfig?: AppDefinition | null,
): string[] {
  if (!Array.isArray(shortCodes) || shortCodes.length === 0) return [];
  const lookup = new Map<string, string>();
  (appConfig?.modules || []).forEach((m) => {
    lookup.set(m.shortCode, m.key);
    lookup.set(m.key, m.key);
  });
  return [...new Set(shortCodes.map((code) => lookup.get(code) || code))];
}

function isRoleAdmin(role: string | null, appConfig?: AppDefinition | null): boolean {
  if (!role) return false;
  const def = appConfig?.roles.find((r) => r.key === role);
  if (def) return Boolean(def.isAdmin);
  return role === 'admin';
}

const DENIAL_BASE = {
  allowed: false as const,
  isSuperAdmin: false,
  isAppAdmin: false,
  role: null,
  modules: [] as string[],
};

export function evaluateAppAccessFromAccount({
  profileState,
  account,
  appId,
  appConfig,
}: {
  profileState: 'signed-out' | 'loading' | 'ready' | 'missing' | 'error';
  account?: HubAccountRecord | null;
  appId?: string | null;
  appConfig?: AppDefinition | null;
}): EvaluatedAppAccess {
  if (profileState === 'signed-out') {
    return { ...DENIAL_BASE, code: 'not-signed-in', reason: '請先登入後再操作。' };
  }
  if (profileState === 'loading') {
    return { ...DENIAL_BASE, code: 'profile-loading', reason: '正在確認帳號權限，請稍候。' };
  }
  if (profileState === 'missing' || !account) {
    return { ...DENIAL_BASE, code: 'profile-missing', reason: '找不到此帳號的權限資料，請聯絡系統管理員。' };
  }
  if (profileState === 'error') {
    return { ...DENIAL_BASE, code: 'profile-error', reason: '無法確認帳號權限，請稍後再試或聯絡系統管理員。' };
  }

  if (account.globalStatus !== 'active') {
    return {
      ...DENIAL_BASE,
      code: 'global-disabled',
      reason: '此帳號已全校停用，請聯絡系統管理員。',
    };
  }

  const superAdmin = Boolean(account.isSuperAdmin);
  if (!appId) {
    // 全校管理後台模式（無指定單一 appId）
    return {
      allowed: true,
      code: 'access-granted',
      reason: null,
      isSuperAdmin: superAdmin,
      isAppAdmin: superAdmin,
      role: superAdmin ? 'super-admin' : null,
      modules: [],
    };
  }

  const resolvedConfig = appConfig || DEFAULT_APPS[appId] || null;
  const appAccess = account.apps?.[appId];

  if (superAdmin) {
    return {
      allowed: true,
      code: 'access-granted',
      reason: null,
      isSuperAdmin: true,
      isAppAdmin: true,
      role: appAccess?.role || 'admin',
      modules: [],
    };
  }

  if (!appAccess) {
    return {
      ...DENIAL_BASE,
      code: 'app-denied',
      reason: `此帳號尚未開通「${resolvedConfig?.name || appId}」使用權限，請聯絡系統管理員。`,
    };
  }
  if (appAccess.status !== 'active') {
    return {
      ...DENIAL_BASE,
      code: 'app-disabled',
      reason: `此帳號在「${resolvedConfig?.name || appId}」的權限已停用，請聯絡系統管理員。`,
    };
  }

  const appAdmin = isRoleAdmin(appAccess.role, resolvedConfig);
  return {
    allowed: true,
    code: 'access-granted',
    reason: null,
    isSuperAdmin: false,
    isAppAdmin: appAdmin,
    role: appAccess.role,
    modules: Array.isArray(appAccess.modules) ? [...appAccess.modules] : [],
  };
}

export function evaluateAppAccessFromClaims(
  claims: HubCustomClaims | null | undefined,
  appId: string,
  appConfig?: AppDefinition | null,
): EvaluatedAppAccess {
  if (!claims || claims.g !== 1) {
    return {
      ...DENIAL_BASE,
      code: claims ? 'global-disabled' : 'profile-missing',
      reason: claims ? '此帳號已全校停用，請聯絡系統管理員。' : '找不到此帳號的權限資料，請聯絡系統管理員。',
    };
  }

  const resolvedConfig = appConfig || DEFAULT_APPS[appId] || null;
  const superAdmin = claims.sa === 1;
  const appEntry = claims.apps?.[appId];
  const role = decodeRoleShortCode(appEntry?.r, resolvedConfig);

  if (superAdmin) {
    return {
      allowed: true,
      code: 'access-granted',
      reason: null,
      isSuperAdmin: true,
      isAppAdmin: true,
      role: role || 'admin',
      modules: [],
    };
  }

  if (!appEntry || !role) {
    return {
      ...DENIAL_BASE,
      code: 'app-denied',
      reason: `此帳號尚未開通「${resolvedConfig?.name || appId}」使用權限，請聯絡系統管理員。`,
    };
  }

  return {
    allowed: true,
    code: 'access-granted',
    reason: null,
    isSuperAdmin: false,
    isAppAdmin: isRoleAdmin(role, resolvedConfig),
    role,
    modules: decodeModuleShortCodes(appEntry.m, resolvedConfig),
  };
}

export function hasAppModule(access: EvaluatedAppAccess | null | undefined, moduleKey: string): boolean {
  if (!access?.allowed) return false;
  return access.isSuperAdmin || access.isAppAdmin || access.modules.includes(moduleKey);
}
