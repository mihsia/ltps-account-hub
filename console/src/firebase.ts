import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { ACCOUNTS_DATABASE_ID } from '../../packages/sdk/src/core';

const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

const firebaseConfig = useEmulator
  ? {
      apiKey: 'demo-key',
      authDomain: 'localhost',
      projectId: 'demo-ltps',
      appId: 'demo-app',
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

export const isFirebaseConfigured =
  useEmulator || Boolean(firebaseConfig.projectId && firebaseConfig.apiKey && firebaseConfig.authDomain);

const app = isFirebaseConfigured ? getApps()[0] || initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;
export const accountsDb = app ? getFirestore(app, ACCOUNTS_DATABASE_ID) : null;
export const functions = app ? getFunctions(app) : null;

if (app && useEmulator && auth && accountsDb && functions) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(accountsDb, '127.0.0.1', 8080);
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
}
