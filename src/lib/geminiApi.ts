import { Capacitor } from '@capacitor/core';
import { auth } from '../firebase';

const defaultApiBaseUrl =
  Capacitor.getPlatform() === 'android'
    ? 'http://localhost:3001'
    : 'http://127.0.0.1:3001';

const apiBaseUrl =
  import.meta.env.VITE_GEMINI_API_BASE_URL?.trim() ||
  defaultApiBaseUrl;

export function getGeminiApiUrl(path: string): string {
  return new URL(path, apiBaseUrl).toString();
}

export async function getFirebaseIdToken(): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error(
      'Sila log masuk sebelum menggunakan penilaian AI.'
    );
  }

  return user.getIdToken();
}
