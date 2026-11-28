import type { AppDefinition, EvaluatedAppAccess, HubAccountRecord, HubCustomClaims } from './types';
export declare function decodeRoleShortCode(shortCode: string | undefined, appConfig?: AppDefinition | null): string | null;
export declare function decodeModuleShortCodes(shortCodes: string[] | undefined, appConfig?: AppDefinition | null): string[];
export declare function evaluateAppAccessFromAccount({ profileState, account, appId, appConfig, }: {
    profileState: 'signed-out' | 'loading' | 'ready' | 'missing' | 'error';
    account?: HubAccountRecord | null;
    appId?: string | null;
    appConfig?: AppDefinition | null;
}): EvaluatedAppAccess;
export declare function evaluateAppAccessFromClaims(claims: HubCustomClaims | null | undefined, appId: string, appConfig?: AppDefinition | null): EvaluatedAppAccess;
export declare function hasAppModule(access: EvaluatedAppAccess | null | undefined, moduleKey: string): boolean;
