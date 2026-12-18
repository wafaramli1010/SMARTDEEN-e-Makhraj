import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSemakReferencePrompt,
  buildSemakReferenceGeminiRequest,
  generateSemakReferenceAssessment,
  getSemakReference,
  InvalidSemakReferenceError,
  readSemakReferenceAssets,
  ReferenceAudioUnavailableError,
  semakReferenceMap,
} from './semakReference.mjs';

const expectedMappings = {
  alif: ['alif.mp3', 'alif salah.mp3', 'ا (Alif / Hamzah)'],
  ba: ['ba.mp3', 'ba salah.mp3', 'ب (Ba)'],
  ta: ['ta.mp3', 'ta salah.mp3', 'ت (Ta)'],
  tha: ['tha.mp3', 'tsa salah.mp3', 'ث (Tha)'],
  jim: ['jim.mp3', 'jim salah.mp3', 'ج (Jim)'],
  'ha-pedas': [
    'ha (pedas).mp3',
    'ha (pedas) salah.mp3',
    'ح (Ha (Pedas))',
  ],
  kha: ['kha.mp3', 'kha salah.mp3', 'خ (Kha)'],
  dal: ['dal.mp3', 'dal salah.mp3', 'د (Dal)'],
  dhal: ['dzal.mp3', 'dzal salah.mp3', 'ذ (Dzal)'],
  ra: ['ra.mp3', 'ra salah.mp3', 'ر (Ra)'],
  zai: ['zai.mp3', 'zai salah.mp3', 'ز (Zai)'],
  sin: ['sin.mp3', 'sin salah.mp3', 'س (Sin)'],
  shin: ['shin.mp3', 'shin salah.mp3', 'ش (Shin)'],
  sad: ['Sod.mp3', 'sad salah.mp3', 'ص (Sad)'],
  dad: ['Dhod.mp3', 'dhad salah.mp3', 'ض (Dhad)'],
  tho: ['Tho.mp3', 'tho salah.mp3', 'ط (Tho)'],
  zo: ['Zo.mp3', 'zo salah.mp3', 'ظ (Zha)'],
  ain: ['Ain.mp3', 'ain salah .mp3', 'ع (Ain)'],
  ghain: ["g'ain.mp3", 'ghain salah.mp3', 'غ (Ghain)'],
  fa: ['fa.mp3', 'fa salah.mp3', 'ف (Fa)'],
  qaf: ['qaf.mp3', 'qaf salah.mp3', 'ق (Qaf)'],
  kaf: ['kaf.mp3', 'kaf salah.mp3', 'ك (Kaf)'],
  lam: ['lam.mp3', 'lam salah.mp3', 'ل (Lam)'],
  mim: ['mim.mp3', 'mim salah.mp3', 'م (Mim)'],
  nun: ['nun.mp3', 'nun salah.mp3', 'ن (Nun)'],
  wau: ['wau.mp3', 'wau salah.mp3', 'و (Wau)'],
  'ha-nipis': [
    'ha besar.mp3',
    'ha (besar) salah.mp3',
    'هـ (Ha)',
  ],
  ya: ['ya.mp3', 'ya salah.mp3', 'ي (Ya)'],
};

test('maps all 28 Semak Kendiri IDs to the exact existing files', () => {
  assert.deepEqual(
    Object.keys(semakReferenceMap).sort(),
    Object.keys(expectedMappings).sort()
  );

  for (const [id, expected] of Object.entries(expectedMappings)) {
    const reference = semakReferenceMap[id];
    assert.equal(
      reference.correctPath.split(/[\\/]/).at(-1),
      expected[0]
    );
    assert.equal(
      reference.wrongPath.split(/[\\/]/).at(-1),
      expected[1]
    );
    assert.equal(reference.target, expected[2]);
  }
});

test('requires identity, sound features and audio matching before accurate', () => {
  const prompt = buildSemakReferencePrompt(
    'ح (Ha (Pedas))',
    'Nafas bersih dari tengah kerongkong.'
  );

  assert.match(prompt, /Sebelum memberikan classification "accurate"/);
  assert.match(prompt, /identiti huruf sasaran dapat dikenal pasti/);
  assert.match(prompt, /ciri bunyi yang boleh didengar sepadan/);
  assert.match(prompt, /kesepadanan audio pengguna dengan rujukan betul/);
  assert.match(prompt, /bukti bercanggah/);
  assert.match(prompt, /"not-evaluated" dan score null/);
});

test('reads all 56 existing reference audio files', async () => {
  for (const reference of Object.values(semakReferenceMap)) {
    const assets = await readSemakReferenceAssets(reference);
    assert.ok(assets.correctAudioBase64.length > 0);
    assert.ok(assets.wrongAudioBase64.length > 0);
  }
});

test('rejects invalid IDs, path traversal and mismatched targets', () => {
  assert.throws(
    () => getSemakReference('../public/media', 'ا (Alif / Hamzah)'),
    InvalidSemakReferenceError
  );
  assert.throws(
    () => getSemakReference('unknown', 'ا (Alif / Hamzah)'),
    InvalidSemakReferenceError
  );
  assert.throws(
    () => getSemakReference('alif', 'ا (Alif)'),
    InvalidSemakReferenceError
  );
});

test('reports missing reference audio without falling back', async () => {
  const reference = semakReferenceMap.alif;

  await assert.rejects(
    readSemakReferenceAssets(reference, async () => {
      const error = new Error('missing');
      error.code = 'ENOENT';
      throw error;
    }),
    ReferenceAudioUnavailableError
  );
});

test('sends all three labeled audio parts in one Gemini request', async () => {
  let callCount = 0;

  const request = buildSemakReferenceGeminiRequest({
    prompt: 'prompt',
    userAudio: {
      mimeType: 'audio/webm',
      audioBase64: 'user',
    },
    correctAudio: {
      audioBase64: 'correct',
    },
    wrongAudio: {
      audioBase64: 'wrong',
    },
  });

  const response = await generateSemakReferenceAssessment({
    generateWithRetry: async (request) => {
      callCount += 1;
      assert.equal(request.model, 'gemini-3.5-flash-lite');
      assert.equal(request.contents.length, 1);

      const parts = request.contents[0].parts;
      const inlineParts = parts.filter(
        (part) => part.inlineData
      );

      assert.equal(inlineParts.length, 3);
      assert.equal(
        parts.find((part) =>
          part.text === 'Rakaman pengguna:'
        )?.text,
        'Rakaman pengguna:'
      );
      assert.equal(
        parts.find((part) =>
          part.text === 'Audio rujukan betul (rujukan utama):'
        )?.text,
        'Audio rujukan betul (rujukan utama):'
      );
      assert.equal(
        parts.find((part) =>
          part.text ===
          'Contoh audio salah (bahan sokongan; belum disahkan):'
        )?.text,
        'Contoh audio salah (bahan sokongan; belum disahkan):'
      );

      assert.deepEqual(
        inlineParts.map((part) => part.inlineData.mimeType),
        ['audio/webm', 'audio/mpeg', 'audio/mpeg']
      );
      assert.deepEqual(
        inlineParts.map((part) => part.inlineData.data),
        ['user', 'correct', 'wrong']
      );

      return { text: '{}' };
    },
    request,
  });

  assert.equal(callCount, 1);
  assert.equal(response.text, '{}');
});
