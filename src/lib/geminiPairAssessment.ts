
import type { RecordedAudioResult } from './audioEngine';
import {
  isValidPairAssessmentResponse,
  type AssessmentClassification,
  type PairAssessmentResponseShape,
  type PairLetterResponseShape,
} from './assessmentResponse';
import {
  getFirebaseIdToken,
  getGeminiApiUrl,
} from './geminiApi';

export type PairClassification =
  AssessmentClassification;

export type PairLetterAssessment =
  PairLetterResponseShape;

export type GeminiPairAssessmentResult =
  PairAssessmentResponseShape;

interface PairRecording {
  recording: RecordedAudioResult;
  target: string;
}

interface AssessPairOptions {
  left: PairRecording;
  right: PairRecording;
  guidance: string;
  signal?: AbortSignal;
}

const API_URL = getGeminiApiUrl('/api/assess-pair');

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Data rakaman tidak sah.'));
        return;
      }

      const base64 = reader.result.split(',')[1];

      if (!base64) {
        reject(new Error('Rakaman audio kosong.'));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error('Gagal membaca rakaman audio.'));
    };

    reader.readAsDataURL(blob);
  });
}

async function prepareRecording(item: PairRecording) {
  if (!item.recording.blob || item.recording.blob.size === 0) {
    throw new Error(
      `Rakaman ${item.target} kosong. Sila rakam semula.`
    );
  }

  return {
    audioBase64: await blobToBase64(item.recording.blob),
    mimeType: item.recording.mimeType
      .split(';')[0]
      .trim()
      .toLowerCase(),
    target: item.target,
  };
}

export async function assessPairWithGemini(
  options: AssessPairOptions
): Promise<GeminiPairAssessmentResult> {
  const [left, right] = await Promise.all([
    prepareRecording(options.left),
    prepareRecording(options.right),
  ]);

  const idToken = await getFirebaseIdToken();

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      left,
      right,
      guidance: options.guidance,
    }),
    signal: options.signal,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data || data.success !== true) {
    throw new Error(
      typeof data?.message === 'string'
        ? data.message
        : 'Penilaian pasangan huruf gagal. Sila cuba semula.'
    );
  }

  if (!isValidPairAssessmentResponse(data)) {
    throw new Error(
      'Respons penilaian pasangan huruf tidak sah.'
    );
  }

  const canCompare =
    data.left.classification !== 'not-evaluated' &&
    data.right.classification !== 'not-evaluated';

  if (
    !canCompare &&
    (
      data.score !== null ||
      data.classification !== 'not-evaluated'
    )
  ) {
    throw new Error(
      'Keputusan perbandingan tidak konsisten.'
    );
  }

  if (canCompare) {
    const expectedScore = Math.round(
      (data.left.score! + data.right.score!) / 2
    );

    const expectedClassification =
      data.left.classification === 'accurate' &&
      data.right.classification === 'accurate'
        ? 'accurate'
        : 'inaccurate';

    if (
      data.score !== expectedScore ||
      data.classification !== expectedClassification
    ) {
      throw new Error(
        'Markah perbandingan tidak konsisten.'
      );
    }
  }

  return data as GeminiPairAssessmentResult;
}
