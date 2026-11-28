export type AccountStatus = 'active' | 'disabled';
export interface AppRoleDefinition {
    key: string;
    label: string;
    shortCode: string;
    isAdmin: boolean;
    supportsModules?: boolean;
}
export interface AppModuleDefinition {
    key: string;
    shortCode: string;
    label: string;
    desc?: string;
}
export interface AppDefinition {
    id: string;
    name: string;
    shortName: string;
    description?: string;
    url?: string;
    targetProjectId?: string;
    accountViewerModules?: string[];
    roles: AppRoleDefinition[];
    modules: AppModuleDefinition[];
}
export interface AppAccessRecord {
    status: AccountStatus;
    role: string;
    modules?: string[];
    updatedAt?: string;
    updatedBy?: string;
    statusChangedAt?: string;
    statusChangedBy?: string;
}
export interface BaseAccountRecord {
    uid: string;
    email: string;
    name: string;
    dept: string;
    jobTitle?: string;
    globalStatus: AccountStatus;
    isSuperAdmin: boolean;
    isBootstrap?: boolean;
    claimsVersion: number;
    createdAt?: string | null;
    updatedAt?: string | null;
}
export interface HubAccountRecord extends BaseAccountRecord {
    apps: Record<string, AppAccessRecord>;
}
export interface AppAccountRecord extends BaseAccountRecord {
    appAccess: AppAccessRecord | null;
}
export interface AppClaimEntry {
    r: string;
    m?: string[];
}
export interface HubCustomClaims {
    g?: number;
    sa?: number;
    v?: number;
    apps?: Record<string, AppClaimEntry>;
}
export interface EvaluatedAppAccess {
    allowed: boolean;
    code: 'access-granted' | 'not-signed-in' | 'profile-loading' | 'profile-missing' | 'profile-error' | 'global-disabled' | 'app-denied' | 'app-disabled' | 'role-denied';
    reason: string | null;
    isSuperAdmin: boolean;
    isAppAdmin: boolean;
    role: string | null;
    modules: string[];
}
export interface ListAccountsAppResponse {
    mode: 'app';
    appId: string;
    canManage: boolean;
    isSuperAdmin: boolean;
    appConfig: AppDefinition;
    accounts: AppAccountRecord[];
}
export interface ListAccountsHubResponse {
    mode: 'hub';
    canManage: boolean;
    apps: AppDefinition[];
    accounts: HubAccountRecord[];
}
export interface MyAccessResponse {
    exists: boolean;
    claimsSynced?: boolean;
    account: HubAccountRecord | null;
    appConfig: AppDefinition | null;
    apps?: AppDefinition[];
}
export interface IssueAppTokenResponse {
    customToken: string;
    targetProjectId: string;
    uid: string;
    claims: HubCustomClaims;
    appConfig: AppDefinition;
    account: HubAccountRecord;
}
export interface ImportRowInput {
    name: string;
    account: string;
    dept: string;
    jobTitle?: string;
    role: string;
    modules?: string;
}
export interface ImportRowResult {
    row: number;
    name: string;
    email: string;
    ok: boolean;
    uid?: string;
    attachedExisting?: boolean;
    error?: string;
}
export interface AccountLogEntry {
    id: string;
    action: string;
    scope: string;
    targetUid?: string | null;
    targetEmail?: string | null;
    actorUid?: string | null;
    actorEmail?: string | null;
    before?: unknown;
    after?: unknown;
    createdAt: string;
}
