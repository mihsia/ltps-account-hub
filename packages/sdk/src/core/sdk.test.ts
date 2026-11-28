import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  DEFAULT_APPS,
  buildAccountImportWorkbook,
  evaluateAppAccessFromAccount,
  evaluateAppAccessFromClaims,
  hasAppModule,
  mapAuthError,
  parseAccountImportWorkbook,
} from './index';

describe('SDK 權限評估與 Claims 解析', () => {
  it('從 Custom Claims 解碼財務填報人員權限與模組', () => {
    const access = evaluateAppAccessFromClaims(
      { g: 1, sa: 0, v: 2, apps: { finance: { r: 'e', m: ['bs', 'bg'] } } },
      'finance',
      DEFAULT_APPS.finance,
    );
    expect(access.allowed).toBe(true);
    expect(access.role).toBe('editor');
    expect(access.isAppAdmin).toBe(false);
    expect(access.modules).toEqual(['basic', 'budget']);
    expect(hasAppModule(access, 'budget')).toBe(true);
    expect(hasAppModule(access, 'library')).toBe(false);
  });

  it('校級超級管理員對任意系統皆具備完整權限', () => {
    const access = evaluateAppAccessFromAccount({
      profileState: 'ready',
      appId: 'patrol',
      account: {
        uid: 'u-super',
        email: 'mihsia@gmail.com',
        name: '管理員',
        dept: '校長室',
        globalStatus: 'active',
        isSuperAdmin: true,
        claimsVersion: 1,
        apps: {},
      },
    });
    expect(access.allowed).toBe(true);
    expect(access.isSuperAdmin).toBe(true);
    expect(access.isAppAdmin).toBe(true);
    expect(hasAppModule(access, 'anything')).toBe(true);
  });

  it('單系統停權時回傳 app-disabled，不誤判為全校停用', () => {
    const access = evaluateAppAccessFromAccount({
      profileState: 'ready',
      appId: 'finance',
      account: {
        uid: 'u2',
        email: 't@tmail.ilc.edu.tw',
        name: '林老師',
        dept: '教務處',
        globalStatus: 'active',
        isSuperAdmin: false,
        claimsVersion: 2,
        apps: {
          finance: { status: 'disabled', role: 'editor', modules: ['budget'] },
          patrol: { status: 'active', role: 'user' },
        },
      },
    });
    expect(access.allowed).toBe(false);
    expect(access.code).toBe('app-disabled');
  });

  it('產生並能正確解析對應系統的 Excel 匯入範本', () => {
    const wb = buildAccountImportWorkbook(DEFAULT_APPS.finance, XLSX) as {
      SheetNames: string[];
      Sheets: Record<string, unknown>;
    };
    const parsed = parseAccountImportWorkbook(wb, XLSX);
    expect(parsed.error).toBeNull();
    expect(parsed.rows.length).toBe(2);
    expect(parsed.rows[0].name).toBe('王小明');
    expect(parsed.rows[0].account).toBe('wang.xm');
  });

  it('映射常見 Firebase Auth 錯誤為繁體中文', () => {
    expect(mapAuthError('auth/popup-closed-by-user')).toBeNull();
    expect(mapAuthError('auth/popup-blocked')).toContain('彈出視窗');
    expect(mapAuthError('auth/wrong-password', { stage: 'link' })).toContain('原密碼');
  });
});
