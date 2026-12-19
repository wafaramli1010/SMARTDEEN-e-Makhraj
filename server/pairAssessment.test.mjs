import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeArabicLetter,
  reconcilePairAssessment,
} from './pairAssessment.mjs';

const accurate = {
  score: 85,
  classification: 'accurate',
  evidence: 'Bunyi konsonan jelas dan sepadan dengan panduan.',
  feedback: 'Sebutan sepadan.',
  suggestion: 'Teruskan latihan.',
};

test('keeps bare Alif and Hamzah spellings distinct during normalization', () => {
  assert.notEqual(normalizeArabicLetter('\u0627'), normalizeArabicLetter('\u0623'));
  assert.notEqual(normalizeArabicLetter('\u0627'), normalizeArabicLetter('\u0621'));
  assert.equal(normalizeArabicLetter('\u0627\u064e\u0640'), '\u0627');
});

test('does not treat an explicit spoken name Alif as makhraj evidence', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u0623',
      recognitionKind: 'letter-name',
      spokenName: 'Alif',
    },
    accurate,
    '\u0627 (Alif)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});

test('allows a full letter name when target consonant sound evidence is present', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u062a',
      recognitionKind: 'letter-name-and-sound',
      spokenName: 'Ta',
    },
    accurate,
    '\u062a (Ta)',
  );

  assert.equal(result.classification, 'accurate');
  assert.equal(result.score, 85);
});

test('keeps a full letter name incomplete when target-aware assessment lacks evidence', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u062a',
      recognitionKind: 'letter-name-and-sound',
      spokenName: 'Ta',
    },
    {
      score: null,
      classification: 'not-evaluated',
      feedback: 'Bukti bunyi tidak mencukupi.',
      suggestion: 'Rakam semula.',
    },
    '\u062a (Ta)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});

test('does not equate a Hamzah name with the Alif target', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u0621',
      recognitionKind: 'letter-name',
      spokenName: 'Hamzah',
    },
    accurate,
    '\u0627 (Alif)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});

test('does not treat an isolated Alef-with-Hamzah sound as the Alif name', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u0623',
      recognitionKind: 'letter-sound',
      spokenName: null,
    },
    accurate,
    '\u0627 (Alif)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});

test('keeps unclear recordings not evaluated even if the targeted assessment scored them', () => {
  const result = reconcilePairAssessment(
    {
      status: 'uncertain',
      recognizedLetter: null,
      recognitionKind: 'uncertain',
      spokenName: null,
    },
    accurate,
    '\u0627 (Alif)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});

test('keeps incomplete target-aware assessments incomplete after explicit name recognition', () => {
  const result = reconcilePairAssessment(
    {
      status: 'recognized',
      recognizedLetter: '\u0623',
      recognitionKind: 'letter-name',
      spokenName: 'Alif',
    },
    {
      score: null,
      classification: 'not-evaluated',
      feedback: 'Bukti tidak mencukupi.',
      suggestion: 'Rakam semula.',
    },
    '\u0627 (Alif)',
  );

  assert.equal(result.classification, 'not-evaluated');
  assert.equal(result.score, null);
});
