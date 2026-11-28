import React from 'react';
import { type Auth, type User } from 'firebase/auth';
import { type Firestore } from 'firebase/firestore';
import type { Functions } from 'firebase/functions';
import { type AccountHubClient, type AppDefinition, type EvaluatedAppAccess, type HubAccountRecord, type HubCustomClaims } from '../core';
export interface LtpsAuthContextValue {
    user: User | null;
    account: HubAccountRecord | null;
    appConfig: AppDefinition | null;
    claims: HubCustomClaims | null;
    access: EvaluatedAppAccess;
    accessDeniedReason: string | null;
    loading: boolean;
    error: string | null;
    isSuperAdmin: boolean;
    isAppAdmin: boolean;
    pendingGoogleEmail: string | null;
    hasModule: (moduleKey: string) => boolean;
    loginWithGoogle: () => Promise<void>;
    loginWithPassword: (email: string, password: string) => Promise<void>;
    cancelGoogleLink: () => void;
    logout: () => Promise<void>;
    refreshAccess: () => Promise<void>;
    client: AccountHubClient | null;
}
export interface LtpsAuthProviderProps {
    /** 校級帳號中心（ltps-account-hub）的 Firebase Auth 實例 */
    auth: Auth | null;
    /** 校級帳號中心（ltps-account-hub）的 Firebase Functions 實例 */
    functions: Functions | null;
    /** 選填：帳號中心的 Firestore 實例，用於即時監聽 claimsVersion 變化 */
    accountsDb?: Firestore | null;
    /** 選填（方案 B 跨專案模式）：業務系統自身的 Firebase Auth 實例，登入後自動以 Custom Token 換發憑證 */
    targetAppAuth?: Auth | null;
    appId?: string | null;
    isConfigured?: boolean;
    children: React.ReactNode;
}
export declare function LtpsAuthProvider({ auth, functions, accountsDb, targetAppAuth, appId, isConfigured, children, }: LtpsAuthProviderProps): React.JSX.Element;
export declare function useLtpsAuth(): LtpsAuthContextValue;
