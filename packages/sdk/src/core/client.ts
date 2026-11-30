import { httpsCallable, type Functions } from 'firebase/functions';
import type {
  AccountLogEntry,
  AccountStatus,
  AppDefinition,
  ImportRowInput,
  ImportRowResult,
  IssueAppTokenResponse,
  ListAccountsAppResponse,
  ListAccountsHubResponse,
  MyAccessResponse,
} from './types';

export interface AccountHubClient {
  getMyAccess: (appId?: string | null) => Promise<MyAccessResponse>;
  issueAppToken: (appId: string) => Promise<IssueAppTokenResponse>;
  listAppAccounts: (appId: string) => Promise<ListAccountsAppResponse>;
  listHubAccounts: () => Promise<ListAccountsHubResponse>;
  createAccount: (payload: {
    appId?: string | null;
    name: string;
    email: string;
    dept: string;
    jobTitle?: string;
    role?: string;
    modules?: string[];
  }) => Promise<{ uid: string; attachedExisting: boolean }>;
  updateAccount: (payload: {
    uid: string;
    appId?: string | null;
    name: string;
    dept: string;
    jobTitle?: string;
    role?: string;
    modules?: string[];
  }) => Promise<{ uid: string }>;
  setAppStatus: (payload: {
    uid: string;
    appId: string;
    status: AccountStatus;
  }) => Promise<{ uid: string; appId: string; status: AccountStatus }>;
  setGlobalStatus: (payload: {
    uid: string;
    status: AccountStatus;
  }) => Promise<{ uid: string; globalStatus: AccountStatus }>;
  setSuperAdmin: (payload: {
    uid: string;
    isSuperAdmin: boolean;
  }) => Promise<{ uid: string; isSuperAdmin: boolean }>;
  importAccounts: (payload: {
    appId: string;
    rows: ImportRowInput[];
  }) => Promise<{ results: ImportRowResult[] }>;
  listApps: () => Promise<{ apps: AppDefinition[] }>;
  upsertApp: (app: AppDefinition) => Promise<{ app: AppDefinition }>;
  deleteApp: (appId: string) => Promise<{ appId: string; deleted: boolean; cleanedAccounts: number }>;
  listLogs: (payload?: { appId?: string | null; limit?: number }) => Promise<{ logs: AccountLogEntry[] }>;
}

export function createAccountHubClient(functions: Functions): AccountHubClient {
  const call = <TReq, TRes>(name: string) => {
    const fn = httpsCallable<TReq, TRes>(functions, name);
    return async (payload: TReq): Promise<TRes> => {
      const res = await fn(payload);
      return res.data;
    };
  };

  return {
    getMyAccess: (appId = null) => call<{ appId: string | null }, MyAccessResponse>('accounts_getMyAccess')({ appId }),
    issueAppToken: (appId) => call<{ appId: string }, IssueAppTokenResponse>('accounts_issueAppToken')({ appId }),
    listAppAccounts: (appId) => call<{ mode: 'app'; appId: string }, ListAccountsAppResponse>('accounts_list')({ mode: 'app', appId }),
    listHubAccounts: () => call<{ mode: 'hub' }, ListAccountsHubResponse>('accounts_list')({ mode: 'hub' }),
    createAccount: call('accounts_create'),
    updateAccount: call('accounts_update'),
    setAppStatus: call('accounts_setAppStatus'),
    setGlobalStatus: call('accounts_setGlobalStatus'),
    setSuperAdmin: call('accounts_setSuperAdmin'),
    importAccounts: call('accounts_import'),
    listApps: () => call<Record<string, never>, { apps: AppDefinition[] }>('accounts_listApps')({}),
    upsertApp: call('accounts_upsertApp'),
    deleteApp: (appId) => call<{ appId: string }, { appId: string; deleted: boolean; cleanedAccounts: number }>('accounts_deleteApp')({ appId }),
    listLogs: (payload = {}) => call<{ appId?: string | null; limit?: number }, { logs: AccountLogEntry[] }>('accounts_listLogs')(payload),
  };
}
