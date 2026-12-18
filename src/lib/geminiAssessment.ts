import type { RecordedAudioResult } from './audioEngine';
import {
  isValidAssessmentResponse,
  type AssessmentClassification,
  type AssessmentResponseShape,
} from './assessmentResponse';
import {
  getFirebaseIdToken,
  getGeminiApiUrl,
} from './geminiApi';

export type AssessmentModule =
  | 'semak'
  | 'keliru'
  | 'fatihah';

export type { AssessmentClassification };

export type GeminiAssessmentResult =
  AssessmentResponseShape;

export interface GeminiAssessmentOptions {
  recording: RecordedAudioResult;
  module: AssessmentModule;
  target: string;
  guidance: string;
  referenceId?: string;
  signal?: AbortSignal;
}

const API_URL = getGeminiApiUrl('/api/assess-audio');

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Audio gagal diproses.'));
        return;
      }

      const base64 = reader.result.split(',')[1];

      if (!base64) {
        reject(new Error('Data audio tidak tersedia.'));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error('Rakaman audio gagal dibaca.'));
    };

    reader.readAsDataURL(blob);
  });
}

export async function assessAudioWithGemini(
  options: GeminiAssessmentOptions
): Promise<GeminiAssessmentResult> {
  const {
    recording,
    module,
    target,
    guidance,
    referenceId,
    signal,
  } = options;

  if (!recording.blob || recording.blob.size === 0) {
    throw new Error('Rakaman audio kosong.');
  }

  const audioBase64 = await blobToBase64(
    recording.blob
  );

  const mimeType = recording.mimeType
    .split(';')[0]
    .trim()
    .toLowerCase();

  const idToken = await getFirebaseIdToken();

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      audioBase64,
      mimeType,
      module,
      target,
      guidance,
      referenceId,
    }),
    signal,
  });

  const result = await response.json();

  if (!response.ok || result.success !== true) {
    throw new Error(
      result.message ||
      'Penilaian AI tidak dapat diselesaikan.'
    );
  }

  if (!isValidAssessmentResponse(result)) {
    throw new Error(
      'Respons penilaian AI tidak sah.'
    );
  }

  return result as GeminiAssessmentResult;
}
