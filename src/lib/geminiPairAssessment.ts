
import type { RecordedAudioResult } from './audioEngine';

export type PairClassification =
  | 'accurate'
  | 'inaccurate'
  | 'not-evaluated';

export interface PairLetterAssessment {
  score: number | null;
  classification: PairClassification;
  feedback: string;
  suggestion: string;
}

export interface GeminiPairAssessmentResult {
  success: true;
  source: string;
  model: string;
  left: PairLetterAssessment;
  right: PairLetterAssessment;
  score: number | null;
  classification: PairClassification;
  comparison: string;
  suggestion: string;
  disclaimer: string;
}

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

const API_URL =
  'http://127.0.0.1:3001/api/assess-pair';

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

function isValidClassification(
  value: unknown
): value is PairClassification {
  return (
    value === 'accurate' ||
    value === 'inaccurate' ||
    value === 'not-evaluated'
  );
}

function isValidScore(
  score: unknown,
  classification: PairClassification
): boolean {
  if (classification === 'not-evaluated') {
    return score === null;
  }

  return (
    typeof score === 'number' &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  );
}

function isValidLetter(
  value: unknown
): value is PairLetterAssessment {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    isValidClassification(item.classification) &&
    isValidScore(item.score, item.classification) &&
    typeof item.feedback === 'string' &&
    typeof item.suggestion === 'string'
  );
}

export async function assessPairWithGemini(
  options: AssessPairOptions
): Promise<GeminiPairAssessmentResult> {
  const [left, right] = await Promise.all([
    prepareRecording(options.left),
    prepareRecording(options.right),
  ]);

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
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

  if (
    !isValidLetter(data.left) ||
    !isValidLetter(data.right) ||
    !isValidClassification(data.classification) ||
    !isValidScore(data.score, data.classification) ||
    typeof data.source !== 'string' ||
    typeof data.model !== 'string' ||
    typeof data.comparison !== 'string' ||
    typeof data.suggestion !== 'string' ||
    typeof data.disclaimer !== 'string'
  ) {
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
