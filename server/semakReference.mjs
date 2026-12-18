import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export class InvalidSemakReferenceError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidSemakReferenceError';
  }
}

export class ReferenceAudioUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ReferenceAudioUnavailableError';
  }
}

const referenceRoot = new URL(
  '../public/media/rujukan/huruf/',
  import.meta.url
);

function referencePath(folder, fileName) {
  return fileURLToPath(new URL(`${folder}/${fileName}`, referenceRoot));
}

export const semakReferenceMap = Object.freeze({
  alif: {
    target: 'ا (Alif / Hamzah)',
    correctPath: referencePath('betul', 'alif.mp3'),
    wrongPath: referencePath('salah', 'alif salah.mp3'),
  },
  ba: {
    target: 'ب (Ba)',
    correctPath: referencePath('betul', 'ba.mp3'),
    wrongPath: referencePath('salah', 'ba salah.mp3'),
  },
  ta: {
    target: 'ت (Ta)',
    correctPath: referencePath('betul', 'ta.mp3'),
    wrongPath: referencePath('salah', 'ta salah.mp3'),
  },
  tha: {
    target: 'ث (Tha)',
    correctPath: referencePath('betul', 'tha.mp3'),
    wrongPath: referencePath('salah', 'tsa salah.mp3'),
  },
  jim: {
    target: 'ج (Jim)',
    correctPath: referencePath('betul', 'jim.mp3'),
    wrongPath: referencePath('salah', 'jim salah.mp3'),
  },
  'ha-pedas': {
    target: 'ح (Ha (Pedas))',
    correctPath: referencePath('betul', 'ha (pedas).mp3'),
    wrongPath: referencePath('salah', 'ha (pedas) salah.mp3'),
  },
  kha: {
    target: 'خ (Kha)',
    correctPath: referencePath('betul', 'kha.mp3'),
    wrongPath: referencePath('salah', 'kha salah.mp3'),
  },
  dal: {
    target: 'د (Dal)',
    correctPath: referencePath('betul', 'dal.mp3'),
    wrongPath: referencePath('salah', 'dal salah.mp3'),
  },
  dhal: {
    target: 'ذ (Dzal)',
    correctPath: referencePath('betul', 'dzal.mp3'),
    wrongPath: referencePath('salah', 'dzal salah.mp3'),
  },
  ra: {
    target: 'ر (Ra)',
    correctPath: referencePath('betul', 'ra.mp3'),
    wrongPath: referencePath('salah', 'ra salah.mp3'),
  },
  zai: {
    target: 'ز (Zai)',
    correctPath: referencePath('betul', 'zai.mp3'),
    wrongPath: referencePath('salah', 'zai salah.mp3'),
  },
  sin: {
    target: 'س (Sin)',
    correctPath: referencePath('betul', 'sin.mp3'),
    wrongPath: referencePath('salah', 'sin salah.mp3'),
  },
  shin: {
    target: 'ش (Shin)',
    correctPath: referencePath('betul', 'shin.mp3'),
    wrongPath: referencePath('salah', 'shin salah.mp3'),
  },
  sad: {
    target: 'ص (Sad)',
    correctPath: referencePath('betul', 'Sod.mp3'),
    wrongPath: referencePath('salah', 'sad salah.mp3'),
  },
  dad: {
    target: 'ض (Dhad)',
    correctPath: referencePath('betul', 'Dhod.mp3'),
    wrongPath: referencePath('salah', 'dhad salah.mp3'),
  },
  tho: {
    target: 'ط (Tho)',
    correctPath: referencePath('betul', 'Tho.mp3'),
    wrongPath: referencePath('salah', 'tho salah.mp3'),
  },
  zo: {
    target: 'ظ (Zha)',
    correctPath: referencePath('betul', 'Zo.mp3'),
    wrongPath: referencePath('salah', 'zo salah.mp3'),
  },
  ain: {
    target: 'ع (Ain)',
    correctPath: referencePath('betul', 'Ain.mp3'),
    wrongPath: referencePath('salah', 'ain salah .mp3'),
  },
  ghain: {
    target: 'غ (Ghain)',
    correctPath: referencePath('betul', "g'ain.mp3"),
    wrongPath: referencePath('salah', 'ghain salah.mp3'),
  },
  fa: {
    target: 'ف (Fa)',
    correctPath: referencePath('betul', 'fa.mp3'),
    wrongPath: referencePath('salah', 'fa salah.mp3'),
  },
  qaf: {
    target: 'ق (Qaf)',
    correctPath: referencePath('betul', 'qaf.mp3'),
    wrongPath: referencePath('salah', 'qaf salah.mp3'),
  },
  kaf: {
    target: 'ك (Kaf)',
    correctPath: referencePath('betul', 'kaf.mp3'),
    wrongPath: referencePath('salah', 'kaf salah.mp3'),
  },
  lam: {
    target: 'ل (Lam)',
    correctPath: referencePath('betul', 'lam.mp3'),
    wrongPath: referencePath('salah', 'lam salah.mp3'),
  },
  mim: {
    target: 'م (Mim)',
    correctPath: referencePath('betul', 'mim.mp3'),
    wrongPath: referencePath('salah', 'mim salah.mp3'),
  },
  nun: {
    target: 'ن (Nun)',
    correctPath: referencePath('betul', 'nun.mp3'),
    wrongPath: referencePath('salah', 'nun salah.mp3'),
  },
  wau: {
    target: 'و (Wau)',
    correctPath: referencePath('betul', 'wau.mp3'),
    wrongPath: referencePath('salah', 'wau salah.mp3'),
  },
  'ha-nipis': {
    target: 'هـ (Ha)',
    correctPath: referencePath('betul', 'ha besar.mp3'),
    wrongPath: referencePath('salah', 'ha (besar) salah.mp3'),
  },
  ya: {
    target: 'ي (Ya)',
    correctPath: referencePath('betul', 'ya.mp3'),
    wrongPath: referencePath('salah', 'ya salah.mp3'),
  },
});

export function getSemakReference(referenceId, target) {
  if (
    typeof referenceId !== 'string' ||
    !Object.hasOwn(semakReferenceMap, referenceId)
  ) {
    throw new InvalidSemakReferenceError(
      'ID rujukan Semak Kendiri tidak sah.'
    );
  }

  const reference = semakReferenceMap[referenceId];

  if (target !== reference.target) {
    throw new InvalidSemakReferenceError(
      'Sasaran tidak sepadan dengan rujukan Semak Kendiri.'
    );
  }

  return reference;
}

export async function readSemakReferenceAssets(
  reference,
  readFileFn = readFile
) {
  try {
    const [correctAudio, wrongAudio] = await Promise.all([
      readFileFn(reference.correctPath),
      readFileFn(reference.wrongPath),
    ]);

    return {
      correctAudioBase64: correctAudio.toString('base64'),
      wrongAudioBase64: wrongAudio.toString('base64'),
    };
  } catch {
    throw new ReferenceAudioUnavailableError(
      'Audio rujukan Semak Kendiri tidak tersedia.'
    );
  }
}

export function buildSemakReferencePrompt(target, guidance) {
  return `
Anda ialah pembantu pembelajaran sebutan huruf Arab
untuk aplikasi pendidikan e-Makhraj.

Modul: semak
Sasaran: ${target}
Panduan: ${guidance}

Tugas: dengar dan bandingkan tiga audio sebenar:
1. Rakaman pengguna.
2. Audio rujukan betul sebagai rujukan utama.
3. Contoh audio salah sebagai bahan sokongan yang belum disahkan.

Dengar audio sebenar sebelum membuat penilaian.
Jangan menganggap pengguna menyebut sasaran dengan betul
hanya kerana sasaran diberikan dalam arahan.

Bezakan identiti huruf daripada ciri bunyi, sifat huruf
dan makhraj. Identiti huruf yang sepadan bukan bukti automatik
bahawa makhraj atau sifat sebutan tepat.

Sebelum memberikan classification "accurate", pastikan semua
syarat berikut telah diperiksa:
- identiti huruf sasaran dapat dikenal pasti
- ciri bunyi yang boleh didengar sepadan dengan sasaran
- kesepadanan audio pengguna dengan rujukan betul dapat
  ditentukan daripada bukti yang jelas

Jika salah satu syarat tidak dipenuhi, bukti bercanggah,
atau kesepadanan tidak dapat ditentukan, gunakan
"not-evaluated" dan score null. Jangan memberikan "accurate"
berdasarkan identiti huruf atau nama huruf sahaja.

Pertimbangkan sebutan nama huruf jika bunyi sasaran dapat
dikenal pasti dengan jelas. Namun, nama huruf sahaja bukan
bukti makhraj tepat.

Bandingkan ciri bunyi yang benar-benar didengar:
- bunyi vokal atau konsonan yang jelas
- perbezaan makhraj dan sifat yang dapat didengar
- kesesuaian dengan rujukan betul
- perbezaan yang nyata daripada contoh salah

Jangan menilai salah hanya kerana perbezaan suara individu,
nada, kelantangan atau timbre. Jangan menganggap contoh salah
sebagai ground truth yang disahkan.

Jangan mereka-reka pemerhatian kedudukan lidah, tekak atau
organ artikulasi yang tidak dapat dipastikan melalui audio.

Jika rakaman senyap, hanya hingar, terlalu lemah, bercanggah,
atau bukti tidak mencukupi:
- classification: "not-evaluated"
- score: null

Jika bukti cukup, berikan anggaran kesepadanan sebutan
antara 0 hingga 100.

Gunakan klasifikasi:
- "accurate": sebutan kelihatan sepadan
- "inaccurate": terdapat kesalahan yang dapat dikenal pasti
- "not-evaluated": bukti audio tidak mencukupi

Evidence mesti menerangkan ciri bunyi yang benar-benar
dibandingkan, bukan sekadar mengulang nama huruf atau panduan.

Berikan maklum balas ringkas dalam Bahasa Melayu.

Pulangkan JSON sahaja:
{
  "score": null,
  "classification": "not-evaluated",
  "evidence": "Ciri bunyi yang benar-benar dibandingkan",
  "feedback": "Maklum balas",
  "suggestion": "Cadangan penambahbaikan"
}

Penilaian ini ialah anggaran prototaip AI,
bukan pengesahan ketepatan makhraj oleh guru tajwid.
`;
}

export function buildSemakReferenceGeminiRequest({
  prompt,
  userAudio,
  correctAudio,
  wrongAudio,
}) {
  return {
    model: 'gemini-3.5-flash-lite',
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          { text: 'Rakaman pengguna:' },
          {
            inlineData: {
              mimeType: userAudio.mimeType,
              data: userAudio.audioBase64,
            },
          },
          {
            text: 'Audio rujukan betul (rujukan utama):',
          },
          {
            inlineData: {
              mimeType: 'audio/mpeg',
              data: correctAudio.audioBase64,
            },
          },
          {
            text:
              'Contoh audio salah (bahan sokongan; belum disahkan):',
          },
          {
            inlineData: {
              mimeType: 'audio/mpeg',
              data: wrongAudio.audioBase64,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  };
}

export async function generateSemakReferenceAssessment({
  generateWithRetry,
  request,
}) {
  return generateWithRetry(request);
}
