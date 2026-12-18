import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import {
  GoogleAuthProvider,
  signInWithCredential,
  type UserCredential,
} from 'firebase/auth';
import { auth } from '../firebase';

const webClientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID?.trim();
let initialization: Promise<void> | null = null;

export class MissingGoogleWebClientIdError extends Error {
  constructor() {
    super(
      'Google Login Android memerlukan VITE_GOOGLE_WEB_CLIENT_ID. Tetapkan Web OAuth client ID dan SHA-1 yang sepadan sebelum menguji.',
    );
    this.name = 'MissingGoogleWebClientIdError';
  }
}

export function isAndroidNativeApp(): boolean {
  return Capacitor.getPlatform() === 'android';
}

export async function signInWithNativeGoogle(): Promise<UserCredential> {
  if (!isAndroidNativeApp()) {
    throw new Error('Log masuk Google native hanya tersedia pada Android.');
  }

  if (!webClientId) {
    throw new MissingGoogleWebClientIdError();
  }

  if (!initialization) {
    initialization = SocialLogin.initialize({
      google: {
        webClientId,
        mode: 'online',
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    }).catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }

  await initialization;

  const { result } = await SocialLogin.login({
    provider: 'google',
    options: {},
  });

  if (!('idToken' in result) || !result.idToken) {
    throw new Error('Google tidak memulangkan ID token untuk pengesahan Firebase.');
  }

  const credential = GoogleAuthProvider.credential(result.idToken);
  return signInWithCredential(auth, credential);
}

export async function signOutNativeGoogle(): Promise<void> {
  if (isAndroidNativeApp()) {
    await SocialLogin.logout({ provider: 'google' });
  }
}
