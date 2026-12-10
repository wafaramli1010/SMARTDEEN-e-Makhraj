import type { RecordedAudioResult } from './audioEngine';

export type AssessmentModule =
  | 'semak'
  | 'keliru'
  | 'fatihah';

export type AssessmentClassification =
  | 'accurate'
  | 'inaccurate'
  | 'not-evaluated';

export interface GeminiAssessmentResult {
  success: true;
  source: string;
  model: string;
  score: number | null;
  classification: AssessmentClassification;
  feedback: string;
  suggestion: string;
  disclaimer: string;
}

export interface GeminiAssessmentOptions {
  recording: RecordedAudioResult;
  module: AssessmentModule;
  target: string;
  guidance: string;
  signal?: AbortSignal;
}

const API_URL =
  'http://127.0.0.1:3001/api/assess-audio';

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

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      audioBase64,
      mimeType,
      module,
      target,
      guidance,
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

  const validClassification =
    result.classification === 'accurate' ||
    result.classification === 'inaccurate' ||
    result.classification === 'not-evaluated';

  const validScore =
    result.classification === 'not-evaluated'
      ? result.score === null
      : typeof result.score === 'number' &&
        Number.isFinite(result.score) &&
        result.score >= 0 &&
        result.score <= 100;

  if (
    !validClassification ||
    !validScore ||
    typeof result.feedback !== 'string' ||
    typeof result.suggestion !== 'string' ||
    typeof result.source !== 'string' ||
    typeof result.model !== 'string' ||
    typeof result.disclaimer !== 'string'
  ) {
    throw new Error(
      'Respons penilaian AI tidak sah.'
    );
  }

  return result as GeminiAssessmentResult;
}
