export function normalizeArabicLetter(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\u0640/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim()
    .split(/\s+/)[0];
}

function normalizeLetterName(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('ms');
}

function extractTargetName(target) {
  const openingParen = target.indexOf('(');
  if (openingParen < 0 || !target.endsWith(')')) return '';
  return target.slice(openingParen + 1, -1).trim();
}

export function reconcilePairAssessment(blind, assessed, target) {
  const expected = normalizeArabicLetter(target);
  const detected = normalizeArabicLetter(blind.recognizedLetter);
  const targetName = normalizeLetterName(extractTargetName(target));
  if (blind.status !== 'recognized') {
    return {
      score: null,
      classification: 'not-evaluated',
      evidence: '',
      feedback:
        blind.status === 'no-speech'
          ? 'Tiada sebutan yang jelas dikesan dalam rakaman.'
          : 'AI belum dapat mengenal pasti huruf dengan yakin.',
      suggestion: `Rakam semula sebutan ${target} dengan jelas.`,
    };
  }

  const isExplicitAlifNameRecognition =
    expected === '\u0627' &&
    detected === '\u0623' &&
    blind.recognitionKind === 'letter-name' &&
    targetName === 'alif' &&
    normalizeLetterName(blind.spokenName) === 'alif';

  const isNameOnlyRecognition =
    blind.recognitionKind === 'letter-name' ||
    isExplicitAlifNameRecognition;

  if (detected !== expected && !isExplicitAlifNameRecognition) {
    const feedback =
      `AI mengesan bunyi yang menyerupai huruf ${detected}, ` +
      `sedangkan huruf sasaran ialah ${expected}. ` +
      'Sebutan mungkin tidak sepadan dengan huruf sasaran.';

    const suggestion =
      `Dengar semula video rujukan ${target} ` +
      'dan latih perbezaan bunyi kedua-dua huruf.';

    if (assessed.classification === 'inaccurate') {
      return {
        score: assessed.score,
        classification: 'inaccurate',
        evidence: assessed.evidence ?? '',
        feedback,
        suggestion,
      };
    }

    return {
      score: null,
      classification: 'not-evaluated',
      evidence: '',
      feedback:
        feedback +
        ' Kedua-dua kaedah AI memberikan penilaian yang bercanggah.',
      suggestion,
    };
  }

  if (
    isNameOnlyRecognition &&
    assessed.classification === 'accurate'
  ) {
    return {
      score: null,
      classification: 'not-evaluated',
      evidence: '',
      feedback:
        'Rakaman hanya menunjukkan nama huruf, bukan bukti ' +
        'bahawa makhrajnya tepat.',
      suggestion: `Rakam semula bunyi ${target} secara terasing.`,
    };
  }

  return assessed;
}
