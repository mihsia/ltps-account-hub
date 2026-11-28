import type { Auth, AuthCredential, AuthProvider, UserCredential } from 'firebase/auth';
export declare class GoogleLinkRequiredError extends Error {
    readonly code = "auth/account-exists-with-different-credential";
    readonly credential: AuthCredential;
    readonly email: string;
    constructor({ credential, email }: {
        credential: AuthCredential;
        email: string;
    });
}
export interface GoogleLinkState {
    error: string | null;
    pendingCredential: AuthCredential | null;
    pendingEmail: string | null;
}
export declare const initialGoogleLinkState: GoogleLinkState;
export type GoogleLinkAction = {
    type: 'set-error';
    error: string | null;
} | {
    type: 'link-required';
    credential: AuthCredential;
    email: string;
} | {
    type: 'google-login-succeeded';
} | {
    type: 'password-login-succeeded';
} | {
    type: 'cancel-link';
} | {
    type: 'logout';
};
export declare function reduceGoogleLinkState(state: GoogleLinkState, action: GoogleLinkAction): GoogleLinkState;
export declare function mapAuthError(code?: string, { stage }?: {
    stage?: 'sign-in' | 'link';
}): string | null;
export declare function startGoogleLogin({ auth, provider, signInWithPopup, credentialFromError, }: {
    auth: Auth;
    provider: AuthProvider;
    signInWithPopup: (auth: Auth, provider: AuthProvider) => Promise<UserCredential>;
    credentialFromError: (error: any) => AuthCredential | null;
}): Promise<UserCredential | null>;
export declare function completePasswordLogin({ auth, email, password, pendingCredential, signInWithEmailAndPassword, linkWithCredential, signOut, }: {
    auth: Auth;
    email: string;
    password: string;
    pendingCredential: AuthCredential | null;
    signInWithEmailAndPassword: (auth: Auth, email: string, password: string) => Promise<UserCredential>;
    linkWithCredential: (user: UserCredential['user'], credential: AuthCredential) => Promise<UserCredential>;
    signOut: (auth: Auth) => Promise<void>;
}): Promise<UserCredential>;
