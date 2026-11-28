import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, type Firestore } from 'firebase/firestore';
import type { Functions } from 'firebase/functions';

import {
  GoogleLinkRequiredError,
  completePasswordLogin,
  createAccountHubClient,
  evaluateAppAccessFromAccount,
  hasAppModule,
  initialGoogleLinkState,
  mapAuthError,
  reduceGoogleLinkState,
  startGoogleLogin,
  type AccountHubClient,
  type AppDefinition,
  type EvaluatedAppAccess,
  type HubAccountRecord,
  type HubCustomClaims,
} from '../core';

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

const LtpsAuthContext = createContext<LtpsAuthContextValue | null>(null);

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

export function LtpsAuthProvider({
  auth,
  functions,
  accountsDb = null,
  targetAppAuth = null,
  appId = null,
  isConfigured = Boolean(auth && functions),
  children,
}: LtpsAuthProviderProps) {
  const client = useMemo(
    () => (functions ? createAccountHubClient(functions) : null),
    [functions],
  );

  const [state, setState] = useState<{
    user: User | null;
    account: HubAccountRecord | null;
    appConfig: AppDefinition | null;
    claims: HubCustomClaims | null;
    profileState: 'signed-out' | 'loading' | 'ready' | 'missing' | 'error';
    loading: boolean;
  }>(() => ({
    user: null,
    account: null,
    appConfig: null,
    claims: null,
    profileState: isConfigured ? 'loading' : 'signed-out',
    loading: isConfigured,
  }));

  const [linkState, dispatchLink] = useReducer(reduceGoogleLinkState, initialGoogleLinkState);

  const loadAccessForUser = useCallback(
    async (fbUser: User, forceTokenRefresh = false) => {
      if (!client) return;
      try {
        if (forceTokenRefresh) {
          await fbUser.getIdToken(true);
        }
        const res = await client.getMyAccess(appId);
        if (res.claimsSynced) {
          await fbUser.getIdToken(true);
        }

        let resolvedClaims: HubCustomClaims | null = null;
        if (res.exists && res.account && targetAppAuth && appId) {
          const evaluated = evaluateAppAccessFromAccount({
            profileState: 'ready',
            account: res.account,
            appId,
            appConfig: res.appConfig,
          });
          if (evaluated.allowed) {
            const brokerRes = await client.issueAppToken(appId);
            await signInWithCustomToken(targetAppAuth, brokerRes.customToken);
            resolvedClaims = brokerRes.claims;
          } else if (targetAppAuth.currentUser) {
            await signOut(targetAppAuth).catch(() => {});
          }
        } else {
          const tokenResult = await fbUser.getIdTokenResult();
          resolvedClaims = (tokenResult.claims || null) as HubCustomClaims | null;
        }

        setState({
          user: fbUser,
          account: res.exists ? res.account : null,
          appConfig: res.appConfig || null,
          claims: resolvedClaims,
          profileState: res.exists ? 'ready' : 'missing',
          loading: false,
        });
      } catch {
        setState({
          user: fbUser,
          account: null,
          appConfig: null,
          claims: null,
          profileState: 'error',
          loading: false,
        });
      }
    },
    [client, appId, targetAppAuth],
  );

  useEffect(() => {
    if (!isConfigured || !auth || !client) {
      setState({
        user: null,
        account: null,
        appConfig: null,
        claims: null,
        profileState: 'signed-out',
        loading: false,
      });
      return;
    }

    let cancelled = false;
    let docUnsub: (() => void) | null = null;
    let lastClaimsVersion: number | null = null;

    const authUnsub = onAuthStateChanged(
      auth,
      (fbUser) => {
        docUnsub?.();
        docUnsub = null;
        lastClaimsVersion = null;

        if (cancelled) return;
        if (!fbUser) {
          setState({
            user: null,
            account: null,
            appConfig: null,
            claims: null,
            profileState: 'signed-out',
            loading: false,
          });
          return;
        }

        setState((prev) => ({
          ...prev,
          user: fbUser,
          profileState: 'loading',
          loading: true,
        }));

        void loadAccessForUser(fbUser, false);

        // 若有傳入 ltps-accounts 的 Firestore 實例，即時監聽本人文件之 claimsVersion，
        // 讓後台異動權限後秒級觸發 getIdToken(true)。
        if (accountsDb) {
          docUnsub = onSnapshot(
            doc(accountsDb, 'accounts', fbUser.uid),
            (snap) => {
              if (cancelled || !snap.exists()) return;
              const data = snap.data() as HubAccountRecord;
              const nextVersion = typeof data.claimsVersion === 'number' ? data.claimsVersion : 1;
              if (lastClaimsVersion !== null && nextVersion !== lastClaimsVersion) {
                void loadAccessForUser(fbUser, true);
              }
              lastClaimsVersion = nextVersion;
            },
            () => {
              // 監聽失敗時不影響主流程（仍以 Callable API 結果為準）
            },
          );
        }
      },
      () => {
        if (cancelled) return;
        setState({
          user: null,
          account: null,
          appConfig: null,
          claims: null,
          profileState: 'error',
          loading: false,
        });
      },
    );

    return () => {
      cancelled = true;
      docUnsub?.();
      authUnsub();
    };
  }, [isConfigured, auth, client, accountsDb, loadAccessForUser]);

  const access = useMemo(
    () =>
      evaluateAppAccessFromAccount({
        profileState: state.profileState,
        account: state.account,
        appId,
        appConfig: state.appConfig,
      }),
    [state.profileState, state.account, appId, state.appConfig],
  );

  const loginWithGoogle = useCallback(async () => {
    if (!auth || linkState.pendingCredential) return;
    dispatchLink({ type: 'set-error', error: null });
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await startGoogleLogin({
        auth,
        provider,
        signInWithPopup,
        credentialFromError: GoogleAuthProvider.credentialFromError,
      });
      dispatchLink({ type: 'google-login-succeeded' });
    } catch (e: unknown) {
      if (e instanceof GoogleLinkRequiredError) {
        dispatchLink({ type: 'link-required', credential: e.credential, email: e.email });
      } else {
        const err = e as { code?: string };
        dispatchLink({ type: 'set-error', error: mapAuthError(err?.code) });
      }
      throw e;
    }
  }, [auth, linkState.pendingCredential]);

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!auth) return;
      dispatchLink({ type: 'set-error', error: null });
      try {
        await completePasswordLogin({
          auth,
          email,
          password,
          pendingCredential: linkState.pendingCredential,
          signInWithEmailAndPassword,
          linkWithCredential,
          signOut,
        });
        dispatchLink({ type: 'password-login-succeeded' });
      } catch (e: unknown) {
        const err = e as { code?: string; stage?: 'sign-in' | 'link' };
        dispatchLink({ type: 'set-error', error: mapAuthError(err?.code, { stage: err?.stage }) });
        throw e;
      }
    },
    [auth, linkState.pendingCredential],
  );

  const cancelGoogleLink = useCallback(() => {
    dispatchLink({ type: 'cancel-link' });
  }, []);

  const logout = useCallback(async () => {
    dispatchLink({ type: 'logout' });
    await Promise.all([
      auth ? signOut(auth) : Promise.resolve(),
      targetAppAuth ? signOut(targetAppAuth) : Promise.resolve(),
    ]);
  }, [auth, targetAppAuth]);

  const refreshAccess = useCallback(async () => {
    if (state.user) await loadAccessForUser(state.user, true);
  }, [state.user, loadAccessForUser]);

  const value = useMemo<LtpsAuthContextValue>(
    () => ({
      user: state.user,
      account: state.account,
      appConfig: state.appConfig,
      claims: state.claims,
      access,
      accessDeniedReason: access.reason,
      loading: state.loading,
      error: linkState.error,
      isSuperAdmin: access.isSuperAdmin,
      isAppAdmin: access.isAppAdmin,
      pendingGoogleEmail: linkState.pendingEmail,
      hasModule: (moduleKey: string) => hasAppModule(access, moduleKey),
      loginWithGoogle,
      loginWithPassword,
      cancelGoogleLink,
      logout,
      refreshAccess,
      client,
    }),
    [
      state.user,
      state.account,
      state.appConfig,
      state.claims,
      state.loading,
      access,
      linkState.error,
      linkState.pendingEmail,
      loginWithGoogle,
      loginWithPassword,
      cancelGoogleLink,
      logout,
      refreshAccess,
      client,
    ],
  );

  return <LtpsAuthContext.Provider value={value}>{children}</LtpsAuthContext.Provider>;
}

export function useLtpsAuth(): LtpsAuthContextValue {
  const ctx = useContext(LtpsAuthContext);
  if (!ctx) throw new Error('useLtpsAuth must be used within LtpsAuthProvider');
  return ctx;
}
