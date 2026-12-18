import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isValidAssessmentResponse,
  isValidPairAssessmentResponse,
} from '../src/lib/assessmentResponse.ts';

const baseAssessment = {
  success: true,
  source: 'gemini-audio',
  model: 'gemini-3.5-flash-lite',
  evidence: 'Bunyi konsonan jelas dan sepadan dengan panduan.',
  feedback: 'Maklum balas.',
  suggestion: 'Cadangan.',
  disclaimer: 'Penilaian prototaip AI.',
};

const basePairLetter = {
  evidence: 'Bunyi konsonan jelas dan sepadan dengan panduan.',
  feedback: 'Maklum balas.',
  suggestion: 'Cadangan.',
};

function assessment(classification, score) {
  return {
    ...baseAssessment,
    classification,
    score,
  };
}

function pairLetter(classification, score) {
  return {
    ...basePairLetter,
    classification,
    score,
  };
}

test('accepts accurate, inaccurate and not-evaluated single responses', () => {
  assert.equal(isValidAssessmentResponse(assessment('accurate', 85)), true);
  assert.equal(isValidAssessmentResponse(assessment('inaccurate', 35)), true);
  assert.equal(isValidAssessmentResponse(assessment('not-evaluated', null)), true);
});

test('rejects missing evidence and inconsistent not-evaluated scores', () => {
  const missingEvidence = assessment('accurate', 85);
  delete missingEvidence.evidence;

  assert.equal(isValidAssessmentResponse(missingEvidence), false);
  assert.equal(
    isValidAssessmentResponse(assessment('not-evaluated', 50)),
    false
  );
});

test('accepts pair responses for all classifications', () => {
  const pair = {
    success: true,
    source: 'gemini-audio-pair',
    model: 'gemini-3.5-flash-lite',
    left: pairLetter('accurate', 85),
    right: pairLetter('accurate', 90),
    score: 88,
    classification: 'accurate',
    comparison: 'Perbandingan.',
    suggestion: 'Cadangan.',
    disclaimer: 'Penilaian prototaip AI.',
  };

  assert.equal(isValidPairAssessmentResponse(pair), true);

  pair.left = pairLetter('inaccurate', 35);
  pair.right = pairLetter('not-evaluated', null);
  pair.score = null;
  pair.classification = 'not-evaluated';

  assert.equal(isValidPairAssessmentResponse(pair), true);

  pair.left = pairLetter('accurate', 85);
  pair.right = pairLetter('inaccurate', 35);
  pair.score = 60;
  pair.classification = 'inaccurate';

  assert.equal(isValidPairAssessmentResponse(pair), true);
});

test('rejects pair evidence that is missing or not a string', () => {
  const pair = {
    success: true,
    source: 'gemini-audio-pair',
    model: 'gemini-3.5-flash-lite',
    left: pairLetter('not-evaluated', null),
    right: pairLetter('not-evaluated', null),
    score: null,
    classification: 'not-evaluated',
    comparison: 'Belum lengkap.',
    suggestion: 'Rakam semula.',
    disclaimer: 'Penilaian prototaip AI.',
  };

  delete pair.left.evidence;
  assert.equal(isValidPairAssessmentResponse(pair), false);

  pair.left = pairLetter('not-evaluated', null);
  pair.left.evidence = 123;
  assert.equal(isValidPairAssessmentResponse(pair), false);
});
