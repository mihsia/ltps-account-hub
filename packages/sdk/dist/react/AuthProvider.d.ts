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
    auth: Auth | null;
    functions: Functions | null;
    accountsDb?: Firestore | null;
    appId?: string | null;
    isConfigured?: boolean;
    children: React.ReactNode;
}
export declare function LtpsAuthProvider({ auth, functions, accountsDb, appId, isConfigured, children, }: LtpsAuthProviderProps): React.JSX.Element;
export declare function useLtpsAuth(): LtpsAuthContextValue;
