// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_APPS, type AccountHubClient } from '../core';
import { LtpsAccountManager } from './LtpsAccountManager';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function createMockClient(): AccountHubClient {
  return {
    getMyAccess: vi.fn(),
    issueAppToken: vi.fn(),
    listAppAccounts: vi.fn(async () => ({
      mode: 'app' as const,
      appId: 'finance',
      canManage: true,
      isSuperAdmin: true,
      appConfig: DEFAULT_APPS.finance,
      accounts: [
        {
          uid: 'admin-1',
          email: 'mihsia@gmail.com',
          name: '校級超管',
          dept: '校長室',
          jobTitle: '管理者',
          globalStatus: 'active' as const,
          isSuperAdmin: true,
          isBootstrap: true,
          claimsVersion: 1,
          appAccess: { status: 'active' as const, role: 'admin', modules: [] },
        },
        {
          uid: 'user-2',
          email: 'wang@tmail.ilc.edu.tw',
          name: '王小明',
          dept: '總務處',
          jobTitle: '出納組長',
          globalStatus: 'active' as const,
          isSuperAdmin: false,
          claimsVersion: 1,
          appAccess: { status: 'active' as const, role: 'editor', modules: ['budget', 'library'] },
        },
      ],
    })),
    listHubAccounts: vi.fn(async () => ({
      mode: 'hub' as const,
      canManage: true,
      apps: Object.values(DEFAULT_APPS),
      accounts: [
        {
          uid: 'user-2',
          email: 'wang@tmail.ilc.edu.tw',
          name: '王小明',
          dept: '總務處',
          jobTitle: '出納組長',
          globalStatus: 'active' as const,
          isSuperAdmin: false,
          claimsVersion: 1,
          apps: {
            finance: { status: 'active' as const, role: 'editor', modules: ['budget'] },
            patrol: { status: 'active' as const, role: 'user', modules: [] },
          },
        },
      ],
    })),
    createAccount: vi.fn(async () => ({ uid: 'new-1', attachedExisting: false })),
    updateAccount: vi.fn(async () => ({ uid: 'user-2' })),
    setAppStatus: vi.fn(async () => ({ uid: 'user-2', appId: 'finance', status: 'disabled' as const })),
    setGlobalStatus: vi.fn(async () => ({ uid: 'user-2', globalStatus: 'disabled' as const })),
    setSuperAdmin: vi.fn(async () => ({ uid: 'user-2', isSuperAdmin: true })),
    importAccounts: vi.fn(async () => ({ results: [] })),
    listApps: vi.fn(async () => ({ apps: Object.values(DEFAULT_APPS) })),
    upsertApp: vi.fn(async (app) => ({ app })),
    deleteApp: vi.fn(async (appId) => ({ appId, deleted: true, cleanedAccounts: 0 })),
    listLogs: vi.fn(async () => ({ logs: [] })),
  };
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  container.remove();
});

describe('LtpsAccountManager 元件', () => {
  it('在 app 模式下呈現單系統名單、超管入口並支援單系統停用', async () => {
    const client = createMockClient();
    await act(async () => {
      root.render(
        <LtpsAccountManager
          mode="app"
          appId="finance"
          client={client}
          currentUid="admin-1"
          hubUrl="https://ltps-accounts.web.app"
        />,
      );
    });

    expect(container.textContent).toContain('財務預算 帳號管理');
    expect(container.textContent).toContain('王小明');
    expect(container.textContent).toContain('歲入歲出');
    expect(container.textContent).toContain('開啟全校帳號管理後台');

    const disableButtons = Array.from(container.querySelectorAll('button')).filter(
      (b) => b.textContent?.trim() === '停用本系統' && !b.disabled,
    );
    expect(disableButtons.length).toBe(1);

    await act(async () => {
      disableButtons[0].click();
    });
    expect(client.setAppStatus).toHaveBeenCalledWith({
      uid: 'user-2',
      appId: 'finance',
      status: 'disabled',
    });
  });

  it('在 hub 模式下呈現多系統權限標籤並支援全校停用', async () => {
    const client = createMockClient();
    await act(async () => {
      root.render(<LtpsAccountManager mode="hub" client={client} currentUid="admin-1" />);
    });

    expect(container.textContent).toContain('全校教職員帳號與權限管理');
    expect(container.textContent).toContain('財務預算 · 填報人員');
    expect(container.textContent).toContain('校園巡堂 · 巡堂人員');

    const globalDisableBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === '全校停用',
    );
    expect(globalDisableBtn).toBeTruthy();

    await act(async () => {
      globalDisableBtn!.click();
    });
    expect(client.setGlobalStatus).not.toHaveBeenCalled();

    const confirmBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === '確認全校停用',
    );
    expect(confirmBtn).toBeTruthy();
    await act(async () => {
      confirmBtn!.click();
    });
    expect(client.setGlobalStatus).toHaveBeenCalledWith({
      uid: 'user-2',
      status: 'disabled',
    });
  });
});
