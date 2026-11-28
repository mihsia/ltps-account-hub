import { describe, expect, it } from 'vitest';
import { transformFinanceUserDoc } from './migrate-from-finance.mjs';

describe('migrate-from-finance 轉換邏輯', () => {
  it('將帶有 principalBoard 的財務填報人員拆分至 finance 與 board 兩個系統權限', () => {
    const doc = transformFinanceUserDoc(
      'uid-1',
      {
        name: '教務主任',
        email: 'Dir@tmail.ilc.edu.tw',
        dept: '教務處',
        role: 'editor',
        status: 'active',
        modules: ['basic', 'principalBoard', 'unknownLegacyModule'],
      },
      '2026-11-28T00:00:00.000Z',
    );

    expect(doc.email).toBe('dir@tmail.ilc.edu.tw');
    expect(doc.globalStatus).toBe('active');
    expect(doc.isSuperAdmin).toBe(false);
    expect(doc.apps.finance).toMatchObject({
      status: 'active',
      role: 'editor',
      modules: ['basic'],
    });
    expect(doc.apps.board).toMatchObject({
      status: 'active',
      role: 'viewer',
    });
  });

  it('將 Bootstrap 超管 mihsia@gmail.com 標記為 isSuperAdmin 且保留原 admin 權限', () => {
    const doc = transformFinanceUserDoc('uid-boot', {
      name: '管理員',
      email: 'mihsia@gmail.com',
      dept: '校長室',
      role: 'admin',
      status: 'active',
      modules: [],
    });
    expect(doc.isSuperAdmin).toBe(true);
    expect(doc.globalStatus).toBe('active');
    expect(doc.apps.finance.role).toBe('admin');
    expect(doc.apps.board.role).toBe('admin');
  });

  it('保留已停用帳號的停用狀態', () => {
    const doc = transformFinanceUserDoc('uid-off', {
      name: '已離職',
      email: 'off@tmail.ilc.edu.tw',
      dept: '總務處',
      role: 'editor',
      status: 'disabled',
      modules: ['budget'],
    });
    expect(doc.globalStatus).toBe('disabled');
    expect(doc.apps.finance.status).toBe('disabled');
  });
});
