import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { DEFAULT_APPS } = require('../lib/config.cjs');
const { buildCustomClaims, measureClaimsBytes } = require('../lib/claims.cjs');
const {
  resolveActorContext,
  canViewHub,
  canManageHub,
  canViewAppAccounts,
  canManageAppAccounts,
  assertCanMutateAccount,
  assertCanDeleteApp,
  projectAccountForCaller,
} = require('../lib/permissions.cjs');
const {
  validateProfileFields,
  validateAppAccessFields,
  validateAppDefinition,
  normalizeImportRow,
  describeSignInDenial,
} = require('../lib/validation.cjs');

describe('Custom Claims 編碼與 1000 bytes 防護', () => {
  it('將財務填報人員的模組壓縮為 2 碼短代碼且控制在極小容量內', () => {
    const claims = buildCustomClaims(
      {
        uid: 'u1',
        email: 'teacher@tmail.ilc.edu.tw',
        globalStatus: 'active',
        isSuperAdmin: false,
        claimsVersion: 4,
        apps: {
          finance: { status: 'active', role: 'editor', modules: ['basic', 'budget', 'library'] },
          patrol: { status: 'active', role: 'user', modules: [] },
          board: { status: 'disabled', role: 'viewer', modules: [] },
        },
      },
      DEFAULT_APPS,
    );

    expect(claims).toEqual({
      g: 1,
      sa: 0,
      v: 4,
      apps: {
        finance: { r: 'e', m: ['bs', 'bg', 'lb'] },
        patrol: { r: 'u' },
      },
    });
    expect(measureClaimsBytes(claims)).toBeLessThan(120);
  });

  it('管理者不攜帶 modules 陣列；全校停用時清空所有 apps claims', () => {
    const adminClaims = buildCustomClaims({
      email: 'admin@tmail.ilc.edu.tw',
      globalStatus: 'active',
      isSuperAdmin: true,
      apps: {
        finance: { status: 'active', role: 'admin', modules: ['basic'] },
      },
    });
    expect(adminClaims).toEqual({ g: 1, sa: 1, v: 1, apps: { finance: { r: 'a' } } });

    const disabledClaims = buildCustomClaims({
      email: 'left@tmail.ilc.edu.tw',
      globalStatus: 'disabled',
      isSuperAdmin: true,
      apps: {
        finance: { status: 'active', role: 'admin' },
      },
    });
    expect(disabledClaims).toEqual({ g: 0, sa: 0, v: 1, apps: {} });
  });

  it('超過 1000 bytes 時拋出明確中文錯誤', () => {
    const giantApps = {};
    for (let i = 0; i < 40; i += 1) {
      giantApps[`system_number_${i}`] = {
        status: 'active',
        role: 'editor',
        modules: ['mod_alpha', 'mod_beta', 'mod_gamma'],
      };
    }
    expect(() =>
      buildCustomClaims({
        email: 'heavy@tmail.ilc.edu.tw',
        globalStatus: 'active',
        apps: giantApps,
      }),
    ).toThrow(/1000 bytes/);
  });
});

describe('雙層管理員分權矩陣（校級超管 vs 單一系統管理員）', () => {
  const superAdmin = resolveActorContext({
    uid: 'super-1',
    email: 'mihsia@gmail.com',
    accountDoc: {
      uid: 'super-1',
      email: 'mihsia@gmail.com',
      globalStatus: 'active',
      isSuperAdmin: true,
      apps: { finance: { status: 'active', role: 'admin' } },
    },
  });

  const financeAdmin = resolveActorContext({
    uid: 'fin-admin',
    email: 'fin@tmail.ilc.edu.tw',
    accountDoc: {
      uid: 'fin-admin',
      email: 'fin@tmail.ilc.edu.tw',
      globalStatus: 'active',
      isSuperAdmin: false,
      apps: { finance: { status: 'active', role: 'admin' } },
    },
  });

  const settingsViewer = resolveActorContext({
    uid: 'fin-viewer',
    email: 'viewer@tmail.ilc.edu.tw',
    accountDoc: {
      uid: 'fin-viewer',
      email: 'viewer@tmail.ilc.edu.tw',
      globalStatus: 'active',
      isSuperAdmin: false,
      apps: { finance: { status: 'active', role: 'editor', modules: ['settings'] } },
    },
  });

  it('正確判定檢視與管理範圍', () => {
    expect(canViewHub(superAdmin)).toBe(true);
    expect(canManageHub(superAdmin)).toBe(true);
    expect(canManageAppAccounts(superAdmin, 'patrol')).toBe(true);

    expect(canViewHub(financeAdmin)).toBe(false);
    expect(canManageAppAccounts(financeAdmin, 'finance')).toBe(true);
    expect(canManageAppAccounts(financeAdmin, 'patrol')).toBe(false);

    expect(canViewAppAccounts(settingsViewer, 'finance')).toBe(true);
    expect(canManageAppAccounts(settingsViewer, 'finance')).toBe(false);
  });

  it('單一系統管理員不可執行全校停用、不可修改他系統、不可動超管帳號', () => {
    const teacher = {
      uid: 't1',
      email: 't1@tmail.ilc.edu.tw',
      globalStatus: 'active',
      isSuperAdmin: false,
    };
    expect(
      assertCanMutateAccount({
        actor: financeAdmin,
        action: 'setGlobalStatus',
        targetUid: 't1',
        targetAccount: teacher,
        nextGlobalStatus: 'disabled',
      }).allowed,
    ).toBe(false);

    expect(
      assertCanMutateAccount({
        actor: financeAdmin,
        action: 'update',
        appId: 'patrol',
        targetUid: 't1',
        targetAccount: teacher,
      }).allowed,
    ).toBe(false);

    expect(
      assertCanMutateAccount({
        actor: financeAdmin,
        action: 'setAppStatus',
        appId: 'finance',
        targetUid: 'super-1',
        targetAccount: { uid: 'super-1', email: 'mihsia@gmail.com', isSuperAdmin: true },
        nextAppStatus: 'disabled',
        appConfig: DEFAULT_APPS.finance,
      }).allowed,
    ).toBe(false);
  });

  it('Bootstrap 超管 mihsia@gmail.com 永遠不可被停用或拔除超管', () => {
    const anotherSuper = resolveActorContext({
      uid: 'super-2',
      email: 'principal@tmail.ilc.edu.tw',
      accountDoc: { uid: 'super-2', email: 'principal@tmail.ilc.edu.tw', globalStatus: 'active', isSuperAdmin: true },
    });
    const bootstrapDoc = { uid: 'super-1', email: 'mihsia@gmail.com', globalStatus: 'active', isSuperAdmin: true };

    expect(
      assertCanMutateAccount({
        actor: anotherSuper,
        action: 'setGlobalStatus',
        targetUid: 'super-1',
        targetAccount: bootstrapDoc,
        nextGlobalStatus: 'disabled',
      }).allowed,
    ).toBe(false);

    expect(
      assertCanMutateAccount({
        actor: anotherSuper,
        action: 'setSuperAdmin',
        targetUid: 'super-1',
        targetAccount: bootstrapDoc,
        nextIsSuperAdmin: false,
      }).allowed,
    ).toBe(false);
  });

  it('單系統模式裁切資料不洩漏其他系統權限', () => {
    const fullDoc = {
      uid: 't1',
      email: 't1@tmail.ilc.edu.tw',
      name: '王小明',
      dept: '教務處',
      globalStatus: 'active',
      isSuperAdmin: false,
      apps: {
        finance: { status: 'active', role: 'editor', modules: ['budget'] },
        patrol: { status: 'active', role: 'admin', modules: [] },
      },
    };
    const projected = projectAccountForCaller(fullDoc, { mode: 'app', appId: 'finance' });
    expect(projected.appAccess).toEqual({ status: 'active', role: 'editor', modules: ['budget'] });
    expect(projected.apps).toBeUndefined();
  });
});

describe('欄位驗證、批次匯入正規化與登入守門', () => {
  it('標準化中文匯入列（自動補 @tmail.ilc.edu.tw、映射中文角色與模組）', () => {
    const row = normalizeImportRow(
      {
        name: '王小明',
        account: 'wang.xm',
        dept: '總務處',
        jobTitle: '出納組長',
        role: '填報人員',
        modules: '歲入歲出、圖書藏書',
      },
      DEFAULT_APPS.finance,
    );
    expect(row).toEqual({
      name: '王小明',
      email: 'wang.xm@tmail.ilc.edu.tw',
      dept: '總務處',
      jobTitle: '出納組長',
      role: 'editor',
      modules: ['budget', 'library'],
    });
    expect(validateProfileFields(row).valid).toBe(true);
    expect(validateAppAccessFields(row, DEFAULT_APPS.finance).valid).toBe(true);
  });

  it('系統註冊定義驗證擋下重複短代碼與非法系統代碼', () => {
    expect(validateAppDefinition({ id: 'Bad ID!', name: 'x', roles: [] }).valid).toBe(false);
    expect(
      validateAppDefinition({
        id: 'leave-record',
        name: '請假系統',
        roles: [
          { key: 'admin', label: '管理者', shortCode: 'a', isAdmin: true },
          { key: 'user', label: '人員', shortCode: 'a', isAdmin: false },
        ],
      }).valid,
    ).toBe(false);
  });

  it('登入守門放行啟用中帳號與 Bootstrap 超管，拒絕未建帳或全校停用帳號', () => {
    expect(describeSignInDenial(null, 'mihsia@gmail.com')).toBeNull();
    expect(describeSignInDenial(null, 'stranger@gmail.com')).toContain('尚未建立');
    expect(describeSignInDenial({ globalStatus: 'disabled' }, 'left@tmail.ilc.edu.tw')).toContain('全校停用');
    expect(describeSignInDenial({ globalStatus: 'active' }, 'ok@tmail.ilc.edu.tw')).toBeNull();
  });
});

const {
  evaluateAppTokenEligibility,
  buildProjectScopedClaims,
  parseServiceAccountsMap,
} = require('../lib/tokenBroker.cjs');

describe('方案 B 跨專案 Token Broker（tokenBroker.cjs）', () => {
  it('允許開通權限之使用者換發目標專案 Custom Token 並優先沿用 externalUids', () => {
    const res = evaluateAppTokenEligibility({
      appId: 'finance',
      accountDoc: {
        uid: 'hub-uid-1',
        email: 'teacher@tmail.ilc.edu.tw',
        globalStatus: 'active',
        isSuperAdmin: false,
        externalUids: { 'ltps-finance-budget': 'legacy-fin-uid-1' },
        apps: { finance: { status: 'active', role: 'editor', modules: ['budget'] } },
      },
    });
    expect(res.allowed).toBe(true);
    expect(res.targetProjectId).toBe('ltps-finance-budget');
    expect(res.targetUid).toBe('legacy-fin-uid-1');
  });

  it('拒絕未開通或已停權使用者換發目標專案 Token', () => {
    const denied = evaluateAppTokenEligibility({
      appId: 'finance',
      accountDoc: {
        uid: 'u2',
        email: 'patrol-only@tmail.ilc.edu.tw',
        globalStatus: 'active',
        apps: { patrol: { status: 'active', role: 'user' } },
      },
    });
    expect(denied.allowed).toBe(false);
    expect(denied.error).toContain('尚未開通');
  });

  it('僅將屬於該 targetProjectId 的系統權限寫入跨專案 Custom Claims（隔離他專案系統）', () => {
    const customApps = {
      ...DEFAULT_APPS,
      music: {
        id: 'music',
        name: '音樂排課',
        targetProjectId: 'music-scheduling',
        roles: [{ key: 'admin', label: '管理者', shortCode: 'a', isAdmin: true }],
        modules: [],
      },
    };
    const scoped = buildProjectScopedClaims({
      targetProjectId: 'ltps-finance-budget',
      appsMap: customApps,
      accountDoc: {
        uid: 'u3',
        email: 't3@tmail.ilc.edu.tw',
        globalStatus: 'active',
        isSuperAdmin: false,
        claimsVersion: 5,
        apps: {
          finance: { status: 'active', role: 'editor', modules: ['budget'] },
          music: { status: 'active', role: 'admin', modules: [] },
        },
      },
    });
    expect(scoped).toEqual({
      g: 1,
      sa: 0,
      v: 5,
      apps: { finance: { r: 'e', m: ['bg'] } },
    });
  });

  it('正確解析並驗證 APP_SERVICE_ACCOUNTS Secret JSON', () => {
    expect(parseServiceAccountsMap('')).toEqual({});
    expect(parseServiceAccountsMap('{"ltps-finance-budget":{"project_id":"ltps-finance-budget"}}')).toEqual({
      'ltps-finance-budget': { project_id: 'ltps-finance-budget' },
    });
    expect(() => parseServiceAccountsMap('not-json')).toThrow(/JSON/);
  });

  it('允許全校啟用中教職員取得 portal（ltps-portal）Token，但尊重明確停用設定', () => {
    const allowed = evaluateAppTokenEligibility({
      appId: 'portal',
      accountDoc: {
        uid: 'u-staff',
        email: 'staff@tmail.ilc.edu.tw',
        globalStatus: 'active',
        isSuperAdmin: false,
        apps: { patrol: { status: 'active', role: 'user' } },
      },
    });
    expect(allowed.allowed).toBe(true);
    expect(allowed.targetProjectId).toBe('ltps-portal');

    const disabledOnPortal = evaluateAppTokenEligibility({
      appId: 'portal',
      accountDoc: {
        uid: 'u-blocked',
        email: 'blocked@tmail.ilc.edu.tw',
        globalStatus: 'active',
        isSuperAdmin: false,
        apps: { portal: { status: 'disabled', role: 'user' } },
      },
    });
    expect(disabledOnPortal.allowed).toBe(false);
    expect(disabledOnPortal.error).toContain('已停用');
  });
});

describe('validateAppDefinition 系統網址安全性防線', () => {
  const baseApp = {
    id: 'music',
    name: '音樂排課系統',
    shortName: '音樂排課',
    targetProjectId: 'music-scheduling',
    roles: [{ key: 'admin', label: '管理者', shortCode: 'a', isAdmin: true }],
    modules: [],
  };

  it('允許空的系統網址、https:// 正式網址與本機 http://localhost', () => {
    expect(validateAppDefinition({ ...baseApp, url: '' }).valid).toBe(true);
    expect(validateAppDefinition({ ...baseApp, url: 'https://campus-patrol.mihsia.workers.dev' }).valid).toBe(true);
    expect(validateAppDefinition({ ...baseApp, url: 'http://localhost:5173' }).valid).toBe(true);
  });

  it('嚴格阻擋 javascript:、data:、ftp: 與非安全 http 外部網址（防 Stored XSS）', () => {
    expect(validateAppDefinition({ ...baseApp, url: 'javascript:alert(1)' }).valid).toBe(false);
    expect(validateAppDefinition({ ...baseApp, url: 'data:text/html,<script>alert(1)</script>' }).valid).toBe(false);
    expect(validateAppDefinition({ ...baseApp, url: 'ftp://example.com' }).valid).toBe(false);
    expect(validateAppDefinition({ ...baseApp, url: 'http://evil.example.com' }).valid).toBe(false);
    expect(validateAppDefinition({ ...baseApp, url: 'not a url' }).valid).toBe(false);
  });
});

describe('刪除自訂系統保護規則（assertCanDeleteApp）', () => {
  const superAdmin = resolveActorContext({
    uid: 'super-1',
    email: 'mihsia@gmail.com',
    accountDoc: {
      uid: 'super-1',
      email: 'mihsia@gmail.com',
      globalStatus: 'active',
      isSuperAdmin: true,
      apps: {},
    },
  });
  const appAdmin = resolveActorContext({
    uid: 'app-admin-1',
    email: 'fin@tmail.ilc.edu.tw',
    accountDoc: {
      uid: 'app-admin-1',
      email: 'fin@tmail.ilc.edu.tw',
      globalStatus: 'active',
      isSuperAdmin: false,
      apps: { finance: { status: 'active', role: 'admin' } },
    },
  });

  it('允許校級超管刪除自訂系統（如 ltps-portal、music）', () => {
    const res = assertCanDeleteApp({ actor: superAdmin, appId: 'ltps-portal' });
    expect(res.allowed).toBe(true);
    expect(res.appId).toBe('ltps-portal');
  });

  it('禁止刪除內建核心系統（finance、board、patrol、portal）', () => {
    for (const coreId of ['finance', 'board', 'patrol', 'portal']) {
      const res = assertCanDeleteApp({ actor: superAdmin, appId: coreId });
      expect(res.allowed).toBe(false);
      expect(res.error).toContain('內建核心系統');
    }
  });

  it('拒絕非校級超管執行刪除系統操作', () => {
    const res = assertCanDeleteApp({ actor: appAdmin, appId: 'ltps-portal' });
    expect(res.allowed).toBe(false);
    expect(res.error).toContain('僅校級超級管理員');
  });
});


