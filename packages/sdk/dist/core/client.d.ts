import { type Functions } from 'firebase/functions';
import type { AccountLogEntry, AccountStatus, AppDefinition, ImportRowInput, ImportRowResult, IssueAppTokenResponse, ListAccountsAppResponse, ListAccountsHubResponse, MyAccessResponse } from './types';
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
    }) => Promise<{
        uid: string;
        attachedExisting: boolean;
    }>;
    updateAccount: (payload: {
        uid: string;
        appId?: string | null;
        name: string;
        dept: string;
        jobTitle?: string;
        role?: string;
        modules?: string[];
    }) => Promise<{
        uid: string;
    }>;
    setAppStatus: (payload: {
        uid: string;
        appId: string;
        status: AccountStatus;
    }) => Promise<{
        uid: string;
        appId: string;
        status: AccountStatus;
    }>;
    setGlobalStatus: (payload: {
        uid: string;
        status: AccountStatus;
    }) => Promise<{
        uid: string;
        globalStatus: AccountStatus;
    }>;
    setSuperAdmin: (payload: {
        uid: string;
        isSuperAdmin: boolean;
    }) => Promise<{
        uid: string;
        isSuperAdmin: boolean;
    }>;
    importAccounts: (payload: {
        appId: string;
        rows: ImportRowInput[];
    }) => Promise<{
        results: ImportRowResult[];
    }>;
    listApps: () => Promise<{
        apps: AppDefinition[];
    }>;
    upsertApp: (app: AppDefinition) => Promise<{
        app: AppDefinition;
    }>;
    deleteApp: (appId: string) => Promise<{
        appId: string;
        deleted: boolean;
        cleanedAccounts: number;
    }>;
    listLogs: (payload?: {
        appId?: string | null;
        limit?: number;
    }) => Promise<{
        logs: AccountLogEntry[];
    }>;
}
export declare function createAccountHubClient(functions: Functions): AccountHubClient;
