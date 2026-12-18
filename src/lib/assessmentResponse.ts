export type AssessmentClassification =
  | 'accurate'
  | 'inaccurate'
  | 'not-evaluated';

export interface AssessmentResponseShape {
  success: true;
  source: string;
  model: string;
  score: number | null;
  classification: AssessmentClassification;
  evidence: string;
  feedback: string;
  suggestion: string;
  disclaimer: string;
}

export interface PairLetterResponseShape {
  score: number | null;
  classification: AssessmentClassification;
  evidence: string;
  feedback: string;
  suggestion: string;
}

export interface PairAssessmentResponseShape {
  success: true;
  source: string;
  model: string;
  left: PairLetterResponseShape;
  right: PairLetterResponseShape;
  score: number | null;
  classification: AssessmentClassification;
  comparison: string;
  suggestion: string;
  disclaimer: string;
}

function isValidClassification(
  value: unknown
): value is AssessmentClassification {
  return (
    value === 'accurate' ||
    value === 'inaccurate' ||
    value === 'not-evaluated'
  );
}

function isValidScore(
  score: unknown,
  classification: AssessmentClassification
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

export function isValidAssessmentResponse(
  value: unknown
): value is AssessmentResponseShape {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    item.success === true &&
    isValidClassification(item.classification) &&
    isValidScore(item.score, item.classification) &&
    typeof item.evidence === 'string' &&
    typeof item.feedback === 'string' &&
    typeof item.suggestion === 'string' &&
    typeof item.source === 'string' &&
    typeof item.model === 'string' &&
    typeof item.disclaimer === 'string'
  );
}

export function isValidPairLetterResponse(
  value: unknown
): value is PairLetterResponseShape {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    isValidClassification(item.classification) &&
    isValidScore(item.score, item.classification) &&
    typeof item.evidence === 'string' &&
    typeof item.feedback === 'string' &&
    typeof item.suggestion === 'string'
  );
}

export function isValidPairAssessmentResponse(
  value: unknown
): value is PairAssessmentResponseShape {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    item.success === true &&
    isValidPairLetterResponse(item.left) &&
    isValidPairLetterResponse(item.right) &&
    isValidClassification(item.classification) &&
    isValidScore(item.score, item.classification) &&
    typeof item.source === 'string' &&
    typeof item.model === 'string' &&
    typeof item.comparison === 'string' &&
    typeof item.suggestion === 'string' &&
    typeof item.disclaimer === 'string'
  );
}
