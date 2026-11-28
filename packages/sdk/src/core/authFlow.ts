import type { Auth, AuthCredential, AuthProvider, UserCredential } from 'firebase/auth';

export class GoogleLinkRequiredError extends Error {
  readonly code = 'auth/account-exists-with-different-credential';
  readonly credential: AuthCredential;
  readonly email: string;

  constructor({ credential, email }: { credential: AuthCredential; email: string }) {
    super('這個 Google 帳號已對應現有的密碼帳號，請輸入原密碼以完成連結');
    this.name = 'GoogleLinkRequiredError';
    this.credential = credential;
    this.email = email;
  }
}

export interface GoogleLinkState {
  error: string | null;
  pendingCredential: AuthCredential | null;
  pendingEmail: string | null;
}

export const initialGoogleLinkState: GoogleLinkState = {
  error: null,
  pendingCredential: null,
  pendingEmail: null,
};

export type GoogleLinkAction =
  | { type: 'set-error'; error: string | null }
  | { type: 'link-required'; credential: AuthCredential; email: string }
  | { type: 'google-login-succeeded' }
  | { type: 'password-login-succeeded' }
  | { type: 'cancel-link' }
  | { type: 'logout' };

export function reduceGoogleLinkState(
  state: GoogleLinkState,
  action: GoogleLinkAction,
): GoogleLinkState {
  switch (action.type) {
    case 'set-error':
      return { ...state, error: action.error };
    case 'link-required':
      return {
        error: null,
        pendingCredential: action.credential,
        pendingEmail: action.email,
      };
    case 'google-login-succeeded':
    case 'password-login-succeeded':
    case 'cancel-link':
    case 'logout':
      return initialGoogleLinkState;
    default:
      return state;
  }
}

export function mapAuthError(code?: string, { stage }: { stage?: 'sign-in' | 'link' } = {}): string | null {
  if (!code) return '登入失敗，請稍後再試';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
  if (code === 'auth/popup-blocked') return '瀏覽器阻擋了 Google 登入視窗，請允許彈出視窗後再試';
  if (code === 'auth/credential-already-use' || code === 'auth/credential-already-in-use') {
    return '此 Google 帳號已連結至其他使用者，請聯絡系統管理員';
  }
  if (code === 'auth/user-disabled') return '此帳號已停用，請聯絡系統管理員';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return stage === 'link' ? '原密碼不正確，請重新輸入以完成連結' : '帳號或密碼不正確';
  }
  if (code === 'auth/too-many-requests') return '嘗試次數過多，請稍後再試';
  if (code === 'auth/network-request-failed') return '網路連線異常，請確認網路狀態後再試';
  if (code === 'auth/blocking-function-error-response' || code === 'auth/internal-error') {
    return '此帳號尚未建立或已停用，請聯絡系統管理員。';
  }
  return `登入失敗（${code}）`;
}

export async function startGoogleLogin({
  auth,
  provider,
  signInWithPopup,
  credentialFromError,
}: {
  auth: Auth;
  provider: AuthProvider;
  signInWithPopup: (auth: Auth, provider: AuthProvider) => Promise<UserCredential>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  credentialFromError: (error: any) => AuthCredential | null;
}): Promise<UserCredential | null> {
  try {
    return await signInWithPopup(auth, provider);
  } catch (err: unknown) {
    const e = err as { code?: string; customData?: { email?: string } };
    if (e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request') {
      return null;
    }
    if (e?.code === 'auth/account-exists-with-different-credential') {
      const credential = credentialFromError(err);
      const email = e.customData?.email || '';
      if (credential && email) {
        throw new GoogleLinkRequiredError({ credential, email });
      }
    }
    throw err;
  }
}

export async function completePasswordLogin({
  auth,
  email,
  password,
  pendingCredential,
  signInWithEmailAndPassword,
  linkWithCredential,
  signOut,
}: {
  auth: Auth;
  email: string;
  password: string;
  pendingCredential: AuthCredential | null;
  signInWithEmailAndPassword: (auth: Auth, email: string, password: string) => Promise<UserCredential>;
  linkWithCredential: (user: UserCredential['user'], credential: AuthCredential) => Promise<UserCredential>;
  signOut: (auth: Auth) => Promise<void>;
}): Promise<UserCredential> {
  let result: UserCredential;
  try {
    result = await signInWithEmailAndPassword(auth, email, password);
  } catch (err: unknown) {
    const e = err as { stage?: string };
    e.stage = 'sign-in';
    throw err;
  }

  if (pendingCredential) {
    try {
      await linkWithCredential(result.user, pendingCredential);
    } catch (err: unknown) {
      await signOut(auth).catch(() => {});
      const e = err as { stage?: string };
      e.stage = 'link';
      throw err;
    }
  }
  return result;
}
