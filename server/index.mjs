import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import {
  normalizeArabicLetter,
  reconcilePairAssessment,
} from "./pairAssessment.mjs";
import {
  buildSemakReferencePrompt,
  buildSemakReferenceGeminiRequest,
  generateSemakReferenceAssessment,
  getSemakReference,
  readSemakReferenceAssets,
  ReferenceAudioUnavailableError,
} from "./semakReference.mjs";
import {
  createSemakDebugLogger,
  createSemakRequestId,
  isSemakDebugEnabled,
} from "./semakDebug.mjs";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProduction =
  process.env.NODE_ENV === "production" ||
  process.env.RENDER === "true";
const semakDebugEnabled =
  isSemakDebugEnabled({ isProduction });
const assessmentDisclaimer =
  "Penilaian ini merupakan anggaran AI berdasarkan rakaman suara. " +
  "Ketepatan makhraj belum disahkan melalui kajian validasi dan " +
  "tidak menggantikan bimbingan guru tajwid.";
const HOST =
  process.env.HOST ||
  (isProduction ? "0.0.0.0" : "127.0.0.1");

const apiKey = process.env.GEMINI_API_KEY;
const firebaseProjectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID;

if (!apiKey) {
  console.error("GEMINI_API_KEY tidak dijumpai.");
  process.exit(1);
}

if (!firebaseProjectId) {
  console.error("FIREBASE_PROJECT_ID tidak dijumpai.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
const firebaseApp = initializeApp({ projectId: firebaseProjectId });
const firebaseAuth = getAuth(firebaseApp);

app.set("trust proxy", 1);

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost",
  "https://localhost",
  "capacitor://localhost",
  "ionic://localhost",
]);

for (const origin of (process.env.CORS_ORIGINS ?? "").split(",")) {
  const normalizedOrigin = origin.trim();
  if (normalizedOrigin) {
    allowedOrigins.add(normalizedOrigin);
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "10mb" }));

const rateLimitMessage =
  "Had permintaan telah dicapai. Sila cuba lagi sebentar.";

const createLimiter = ({
  windowMs,
  limit,
  keyGenerator,
}) =>
  rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message: rateLimitMessage,
      });
    },
  });

const ipMinuteLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 60,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? "unknown"),
});

const ipDailyLimiter = createLimiter({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 100,
  keyGenerator: (req) => ipKeyGenerator(req.ip ?? "unknown"),
});

const audioUidMinuteLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.firebaseUid,
});

const pairUidMinuteLimiter = createLimiter({
  windowMs: 60 * 1000,
  limit: 5,
  keyGenerator: (req) => req.firebaseUid,
});

const audioUidDailyLimiter = createLimiter({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 50,
  keyGenerator: (req) => req.firebaseUid,
});

const pairUidDailyLimiter = createLimiter({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 25,
  keyGenerator: (req) => req.firebaseUid,
});

async function requireFirebaseAuth(req, res, next) {
  const authorization = req.get("authorization");
  const match = authorization?.match(/^Bearer (.+)$/i);

  if (!match) {
    return res.status(401).json({
      success: false,
      message: "Token Firebase diperlukan.",
    });
  }

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(match[1]);
    req.firebaseUid = decodedToken.uid;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Token Firebase tidak sah atau telah tamat tempoh.",
    });
  }
}

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend e-Makhraj sedang berjalan.",
    apiKeyConfigured: true,
  });
});

app.get("/api/models", (req, res, next) => {
  if (isProduction) {
    return res.status(404).json({
      success: false,
      message: "Endpoint tidak tersedia.",
    });
  }
  return requireFirebaseAuth(req, res, next);
}, async (req, res) => {
  try {
    const pager = await ai.models.list();
    const models = [];

    for await (const model of pager) {
      models.push({
        name: model.name,
        displayName: model.displayName,
      });
    }

    res.json({
      success: true,
      models,
    });
  } catch (error) {
    console.error("Ujian sambungan Gemini gagal.");

    res.status(502).json({
      success: false,
      message: "Gagal mendapatkan senarai model Gemini.",
      status: error.status ?? null,
    });
  }
});
app.post(
  "/api/assess-audio",
  ipMinuteLimiter,
  ipDailyLimiter,
  requireFirebaseAuth,
  audioUidMinuteLimiter,
  audioUidDailyLimiter,
  async (req, res) => {
  const {
    audioBase64,
    mimeType,
    module,
    target,
    guidance = "",
    referenceId,
  } = req.body ?? {};

  const allowedModules = ["semak", "keliru", "fatihah"];

  const allowedMimeTypes = [
    "audio/webm",
    "audio/wav",
    "audio/mp3",
    "audio/mpeg",
    "audio/ogg",
    "audio/mp4",
  ];

  if (
    typeof audioBase64 !== "string" ||
    !audioBase64 ||
    audioBase64.length > 8000000 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(audioBase64) ||
    !allowedMimeTypes.includes(mimeType) ||
    !allowedModules.includes(module) ||
    typeof target !== "string" ||
    !target.trim() ||
    target.length > 2000 ||
    typeof guidance !== "string" ||
    guidance.length > 4000 ||
    (module === "semak" &&
      typeof referenceId !== "string") ||
    (module !== "semak" && referenceId !== undefined)
  ) {
    return res.status(400).json({
      success: false,
      message: "Data audio atau sasaran tidak sah.",
    });
  }

  let semakReference = null;
  let semakDebug = null;

  if (module === "semak") {
    try {
      semakReference = getSemakReference(referenceId, target);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Data audio atau sasaran tidak sah.",
      });
    }

    semakDebug = createSemakDebugLogger({
      enabled: semakDebugEnabled,
      requestId: createSemakRequestId(),
    });
  }

  const moduleInstructions = {
    semak:
      "Nilai bunyi sebenar huruf sasaran dan ciri makhraj serta sifatnya.",
    keliru:
      "Nilai ciri bunyi sebenar dan bezakan makhraj sasaran daripada huruf lain.",
    fatihah:
      "Periksa bacaan ayat, kalimah tertinggal dan kesalahan sebutan yang ketara. Jangan menganggap ayat betul hanya kerana perkataan dapat dikenali.",
  };

  const prompt = `
Anda ialah pembantu pembelajaran sebutan huruf Arab
untuk aplikasi pendidikan e-Makhraj.

Modul: ${module}
Sasaran: ${target}
Panduan: ${guidance}

Tugas: ${moduleInstructions[module]}

Dengar audio sebenar sebelum membuat penilaian.
Jangan menganggap pengguna menyebut sasaran dengan betul
hanya kerana sasaran diberikan dalam arahan.

Nilai ciri bunyi yang benar-benar didengar:
- bunyi vokal atau konsonan yang jelas
- perbezaan makhraj dan sifat yang dapat didengar
- kesesuaian dengan panduan sasaran

Padanan nama huruf atau pengenalan identiti huruf
bukan bukti bahawa makhrajnya tepat.
Jika rakaman hanya menyebut nama huruf, hanya mengandungi
identiti huruf tanpa ciri bunyi yang cukup, atau bukti
makhraj tidak jelas, gunakan "not-evaluated" dan score null.

Jika audio senyap, hanya hingar, terlalu lemah,
tidak jelas atau tidak dapat dinilai:
- classification: "not-evaluated"
- score: null

Jika audio boleh dinilai, berikan anggaran kesepadanan
sebutan antara 0 hingga 100.

Gunakan klasifikasi:
- "accurate": sebutan kelihatan sepadan
- "inaccurate": terdapat kesalahan yang dapat dikenal pasti
- "not-evaluated": bukti audio tidak mencukupi

Jangan mereka kesalahan artikulasi yang tidak dapat didengar.
Jangan mendakwa kedudukan lidah atau kerongkong dapat
dipastikan hanya daripada rakaman audio.

Berikan maklum balas ringkas dalam Bahasa Melayu.

Pulangkan JSON sahaja:
{
  "score": null,
  "classification": "not-evaluated",
  "evidence": "Ciri bunyi yang benar-benar didengar",
  "feedback": "Maklum balas",
  "suggestion": "Cadangan penambahbaikan"
}

Penilaian ini ialah anggaran prototaip AI,
bukan pengesahan ketepatan makhraj oleh guru tajwid.
`;

  try {
    let response;

    if (module === "semak") {
      const referenceAssets =
        await readSemakReferenceAssets(semakReference);

      const request =
        buildSemakReferenceGeminiRequest({
          prompt: buildSemakReferencePrompt(target, guidance),
          userAudio: {
            mimeType,
            audioBase64,
          },
          correctAudio: {
            audioBase64:
              referenceAssets.correctAudioBase64,
          },
          wrongAudio: {
            audioBase64:
              referenceAssets.wrongAudioBase64,
          },
        });

      semakDebug.logRequest({
        referenceId,
        target,
        request,
        userAudio: {
          mimeType,
          audioBase64,
        },
        correctAudio: {
          audioBase64:
            referenceAssets.correctAudioBase64,
        },
        wrongAudio: {
          audioBase64:
            referenceAssets.wrongAudioBase64,
        },
      });

      response = await generateSemakReferenceAssessment({
        generateWithRetry,
        request,
      });
    } else {
      response = await generateWithRetry({
        model: "gemini-3.5-flash-lite",
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
    }

    const result = JSON.parse(response.text ?? "{}");

    if (module === "semak") {
      semakDebug.logRawResponse(result);
    }

    const validClassification = [
      "accurate",
      "inaccurate",
      "not-evaluated",
    ].includes(result.classification);

    const validScore =
      result.classification === "not-evaluated"
        ? result.score === null
        : Number.isFinite(result.score) &&
          result.score >= 0 &&
          result.score <= 100;

    const evidence =
      typeof result.evidence === "string"
        ? result.evidence.trim()
        : "";
    result.evidence = evidence;

    if (
      !validClassification ||
      !validScore ||
      typeof result.feedback !== "string" ||
      typeof result.suggestion !== "string"
    ) {
      throw new Error("Respons penilaian tidak sah.");
    }

    if (
      result.classification !== "not-evaluated" &&
      evidence.length < 10
    ) {
      result.score = null;
      result.classification = "not-evaluated";
      result.evidence = "";
      result.feedback =
        "Bukti audio tidak mencukupi untuk menilai makhraj.";
      result.suggestion =
        "Rakam semula bunyi huruf secara terasing dan jelas.";
    }

    if (module === "semak") {
      semakDebug.logFinalDecision(result);
    }

    return res.json({
      success: true,
      source: "gemini-audio",
      model: "gemini-3.5-flash-lite",
      score: result.score,
      classification: result.classification,
      evidence: result.evidence,
      feedback: result.feedback,
      suggestion: result.suggestion,
      disclaimer: assessmentDisclaimer,
    });
  } catch (error) {
    if (error instanceof ReferenceAudioUnavailableError) {
      console.error(
        "Audio rujukan Semak Kendiri tidak tersedia."
      );

      return res.status(502).json({
        success: false,
        message:
          "Audio rujukan Semak Kendiri tidak tersedia.",
      });
    }

    console.error(
      "Analisis Gemini gagal:",
      error.status ?? "unknown"
    );

    return res.status(error.status === 504 ? 504 : 502).json({
      success: false,
      message: "Analisis Gemini tidak dapat diselesaikan.",
      status: error.status ?? null,
    });
  }
});
async function recognizePairBlind(left, right) {
  const prompt = `
Anda ialah pembantu pengecaman bunyi huruf Arab.

Dengar rakaman A dan rakaman B secara berasingan.

Anda tidak diberikan huruf sasaran.
Kenal pasti identiti huruf dengan mendengar keseluruhan sebutan.
Pengguna mungkin menyebut nama huruf penuh atau bunyi huruf
yang berbaris fathah.

Arahan penting:
- Jangan menganggap kedua-dua rakaman mengandungi
  huruf yang berbeza.
- Kedua-dua rakaman mungkin mengandungi huruf sama.
- Jika nama huruf "Alif" disebut dengan jelas, kenal pasti
  identiti huruf itu sebagai Alif (ا), walaupun nama tersebut
  bermula dengan bunyi glotal. Pulangkan recognizedLetter "ا",
  recognitionKind "letter-name" dan spokenName "Alif".
- Hamzah (ء) ialah identiti huruf berasingan. Jangan menukar
  nama Alif menjadi Hamzah atau menganggap semua bentuk Alif
  dan Hamzah setara. Jika nama "Hamzah" disebut dengan jelas,
  pulangkan identiti ء dan spokenName "Hamzah".
- Jika nama huruf penuh dapat dikenal pasti tetapi bunyi
  konsonan sasaran tidak dapat dibezakan daripada nama itu,
  gunakan recognitionKind "letter-name".
- Jika nama huruf penuh dapat dikenal pasti dan bunyi konsonan
  sasaran benar-benar didengar dalam sebutan itu, gunakan
  recognitionKind "letter-name-and-sound".
- Untuk bunyi huruf berbaris fathah, dengar konsonan utama
  dan bunyi fathah secara bersama. Jangan menukar identiti
  kerana bunyi vokal "a" sahaja.
- Bagi bunyi huruf yang dikenal pasti tanpa nama huruf penuh,
  gunakan recognitionKind "letter-sound" dan spokenName null.
- Jangan meneka jika bunyi tidak jelas.
- Jika senyap atau hanya hingar, gunakan "no-speech".
- Jika terdapat bunyi tetapi huruf tidak dapat
  dikenal pasti, gunakan "uncertain".
- Jika huruf dapat dikenal pasti, gunakan "recognized".
- Pengenalan identiti huruf bukan bukti ketepatan makhraj.
- Jangan menilai makhraj tepat hanya kerana identiti
  huruf sepadan dengan sasaran.
- Nama huruf boleh dikenali untuk identiti, tetapi
  status "recognized" kerana nama sahaja tidak boleh
  digunakan sebagai bukti ketepatan makhraj.
- Jangan mendakwa kedudukan lidah atau kerongkong
  dapat dipastikan daripada audio sahaja.

Gunakan satu aksara huruf Arab bagi recognizedLetter.
Gunakan null jika huruf tidak dapat dikenal pasti.

Terangkan ciri bunyi yang benar-benar didengar
dalam Bahasa Melayu.

Pulangkan JSON sahaja:

{
  "left": {
    "status": "uncertain",
    "recognizedLetter": null,
    "recognitionKind": "uncertain",
    "spokenName": null,
    "observation": ""
  },
  "right": {
    "status": "uncertain",
    "recognizedLetter": null,
    "recognitionKind": "uncertain",
    "spokenName": null,
    "observation": ""
  },
  "comparison": ""
}
`;

  const response = await generateWithRetry({
    model: "gemini-3.5-flash-lite",
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          { text: "Rakaman A:" },
          {
            inlineData: {
              mimeType: left.mimeType,
              data: left.audioBase64,
            },
          },
          { text: "Rakaman B:" },
          {
            inlineData: {
              mimeType: right.mimeType,
              data: right.audioBase64,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const result = JSON.parse(response.text ?? "{}");

  const validRecognition = (item) =>
    item &&
    ["recognized", "uncertain", "no-speech"].includes(item.status) &&
    typeof item.observation === "string" &&
    (
      item.status === "recognized"
        ? typeof item.recognizedLetter === "string" &&
          /^[ءاأإآبتثجحخدذرزسشصضطظعغفقكلمنهويى]$/.test(item.recognizedLetter) &&
          (
            item.recognitionKind === "letter-name" ||
            item.recognitionKind === "letter-name-and-sound"
              ? typeof item.spokenName === "string" &&
                item.spokenName.trim().length > 0 &&
                item.spokenName.length <= 40
              : item.recognitionKind === "letter-sound" &&
                item.spokenName === null
          )
        : item.recognizedLetter === null &&
          item.recognitionKind === "uncertain" &&
          item.spokenName === null
    );

  if (
    !validRecognition(result.left) ||
    !validRecognition(result.right) ||
    typeof result.comparison !== "string"
  ) {
    throw new Error("Respons pengecaman bunyi tidak sah.");
  }

  return result;
}

app.post(
  "/api/assess-pair",
  ipMinuteLimiter,
  ipDailyLimiter,
  requireFirebaseAuth,
  pairUidMinuteLimiter,
  pairUidDailyLimiter,
  async (req, res) => {
  const { left, right, guidance = "" } = req.body ?? {};

  const allowedMimeTypes = [
    "audio/webm",
    "audio/wav",
    "audio/mp3",
    "audio/mpeg",
    "audio/ogg",
    "audio/mp4",
  ];

  const validAudio = (item) =>
    item &&
    typeof item.audioBase64 === "string" &&
    item.audioBase64.length > 0 &&
    item.audioBase64.length <= 4000000 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(item.audioBase64) &&
    allowedMimeTypes.includes(item.mimeType) &&
    typeof item.target === "string" &&
    item.target.trim().length > 0 &&
    item.target.length <= 200;

  if (
    !validAudio(left) ||
    !validAudio(right) ||
    left.target.trim() === right.target.trim() ||
    typeof guidance !== "string" ||
    guidance.length > 4000
  ) {
    return res.status(400).json({
      success: false,
      message: "Data pasangan rakaman tidak sah.",
      }
    );
  }

  const prompt = `
Anda ialah pembantu pembelajaran sebutan huruf Arab
untuk aplikasi pendidikan e-Makhraj.

Modul: Pasangan Keliru

Rakaman pertama: ${left.target}
Rakaman kedua: ${right.target}

Panduan pembelajaran:
${guidance}

Dengar kedua-dua rakaman secara berasingan.
Nilai setiap rakaman berdasarkan huruf sasarannya.

Nilai ciri bunyi yang benar-benar didengar, bukan sekadar
identiti atau nama huruf. Padanan identiti bukan bukti
bahawa makhraj atau sifat sebutan tepat.

Bandingkan perbezaan bunyi kedua-dua huruf,
termasuk ciri makhraj dan sifat yang boleh didengar.

Jangan menganggap sebutan betul hanya kerana
huruf sasaran diberikan dalam arahan.

Jika rakaman senyap, hanya hingar atau tidak jelas,
tetapkan classification kepada "not-evaluated"
dan score kepada null bagi rakaman tersebut.

Jangan mereka kesalahan yang tidak dapat didengar.
Jangan mendakwa kedudukan lidah atau kerongkong
dapat dipastikan hanya melalui audio.

Jika salah satu rakaman tidak dapat dinilai,
jelaskan bahawa perbandingan belum lengkap.

Jika pengguna menyebut nama huruf sasaran, nilai bunyi
konsonan sasaran yang benar-benar didengar dalam keseluruhan
sebutan. Jangan menolak rakaman semata-mata kerana nama penuh
disebut. Jangan memberikan markah tepat hanya kerana nama
huruf dikenali. Alif (ا) dan Hamzah (ء) ialah huruf
berasingan. Jika rakaman hanya menyebut nama huruf atau bukti
ciri bunyi tidak mencukupi, gunakan "not-evaluated".

Gunakan klasifikasi:
- accurate
- inaccurate
- not-evaluated

Berikan maklum balas dalam Bahasa Melayu.

Pulangkan JSON sahaja dengan struktur berikut:
{
  "left": {
    "score": null,
    "classification": "not-evaluated",
    "evidence": "Ciri bunyi yang benar-benar didengar",
    "feedback": "",
    "suggestion": ""
  },
  "right": {
    "score": null,
    "classification": "not-evaluated",
    "evidence": "Ciri bunyi yang benar-benar didengar",
    "feedback": "",
    "suggestion": ""
  },
  "comparison": "",
  "suggestion": ""
}

Markah ialah anggaran kesepadanan prototaip AI
antara 0 hingga 100, bukan pengesahan guru tajwid.
`;

  try {
    const blindResult = await recognizePairBlind(left, right);

    console.log(
      "BLIND RECOGNITION:",
      JSON.stringify(blindResult, null, 2)
    );

    console.log("SASARAN SEBENAR:", {
      left: left.target,
      right: right.target,
    });

    const response = await generateWithRetry({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts: [
            
{
  text: prompt + `

HASIL PENGECAMAN AUDIO TANPA SASARAN:
${JSON.stringify(blindResult)}

Gunakan hasil pengecaman ini sebagai bukti tambahan,
bukan sebagai fakta yang pasti dan bukan bukti ketepatan
makhraj. Pengenalan identiti sahaja tidak boleh menghasilkan
classification "accurate".

Jika huruf yang dikenal pasti berbeza daripada sasaran,
periksa semula audio dan nilai ketidakpadanan tersebut.

Jangan memberikan status accurate semata-mata
kerana huruf sasaran diberikan.

Jika bukti bercanggah atau tidak mencukupi,
gunakan not-evaluated dan score null.

Jika huruf sepadan, teruskan menilai ciri bunyi
yang boleh didengar, termasuk konsonan pada sebutan
berbaris fathah. Jika bukti makhraj tidak cukup,
gunakan not-evaluated dan score null.
Jangan memberikan markah 100 secara automatik.
`,
},

            { text: `Rakaman pertama: ${left.target}` },
            {
              inlineData: {
                mimeType: left.mimeType,
                data: left.audioBase64,
              },
            },
            { text: `Rakaman kedua: ${right.target}` },
            {
              inlineData: {
                mimeType: right.mimeType,
                data: right.audioBase64,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const result = JSON.parse(response.text ?? "{}");

    const validResult = (item) =>
      item &&
      [
        "accurate",
        "inaccurate",
        "not-evaluated",
      ].includes(item.classification) &&
      (
        item.classification === "not-evaluated"
          ? item.score === null
          : Number.isFinite(item.score) &&
            item.score >= 0 &&
            item.score <= 100
      ) &&
      typeof item.feedback === "string" &&
      typeof item.suggestion === "string";

    if (
      !validResult(result.left) ||
      !validResult(result.right) ||
      typeof result.comparison !== "string" ||
      typeof result.suggestion !== "string"
    ) {
      throw new Error("Respons perbandingan tidak sah.");
    }

    for (const item of [result.left, result.right]) {
      item.evidence =
        typeof item.evidence === "string"
          ? item.evidence.trim()
          : "";

      if (
        item.classification !== "not-evaluated" &&
        item.evidence.trim().length < 10
      ) {
        item.score = null;
        item.classification = "not-evaluated";
        item.evidence = "";
        item.feedback =
          "Bukti audio tidak mencukupi untuk menilai makhraj.";
        item.suggestion =
          "Rakam semula bunyi huruf secara terasing dan jelas.";
      }
    }

    result.left = reconcilePairAssessment(
      blindResult.left,
      result.left,
      left.target
    );

    result.right = reconcilePairAssessment(
      blindResult.right,
      result.right,
      right.target
    );

    if (
      result.left.classification === "inaccurate" ||
      result.right.classification === "inaccurate"
    ) {
      result.comparison =
        "Sekurang-kurangnya satu sebutan belum sepadan " +
        "dengan huruf sasaran. " +
        result.left.feedback + " " +
        result.right.feedback;

      result.suggestion =
        "Dengar semula video rujukan dan ulang latihan " +
        "huruf yang kurang tepat.";
    }

    const canCompare =
      result.left.classification !== "not-evaluated" &&
      result.right.classification !== "not-evaluated";

    const overallScore = canCompare
      ? Math.round(
          (result.left.score + result.right.score) / 2
        )
      : null;

    const classification = !canCompare
      ? "not-evaluated"
      : result.left.classification === "accurate" &&
        result.right.classification === "accurate"
        ? "accurate"
        : "inaccurate";

    return res.json({
      success: true,
      source: "gemini-audio-pair",
      model: "gemini-3.5-flash-lite",
      left: result.left,
      right: result.right,
      score: overallScore,
      classification,
      comparison: canCompare
        ? result.comparison
        : "Perbandingan belum lengkap kerana sekurang-kurangnya satu rakaman tidak dapat dinilai.",
      suggestion: canCompare
        ? result.suggestion
        : "Rakam semula huruf yang tidak dapat dinilai.",
      disclaimer: assessmentDisclaimer,
    });
  } catch (error) {
    console.error("Analisis pasangan Gemini gagal:", {
  status: error.status ?? "unknown",
  name: error.name,
  message: String(error.message ?? "")
    .replaceAll(apiKey, "[REDACTED]"),
});

    return res.status(error.status === 504 ? 504 : 502).json({
      success: false,
      message: "Analisis pasangan huruf tidak dapat diselesaikan.",
      status: error.status ?? null,
    });
  }
});

app.listen(PORT, HOST, () => {
  console.log("Backend e-Makhraj berjaya dihidupkan.");
  console.log(`http://${HOST}:${PORT}`);
  console.log("API key telah dimuatkan.");
});
async function generateWithRetry(options) {
  const overallDeadline =
    Date.now() + 50 * 1000;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const remainingMs = overallDeadline - Date.now();
    if (remainingMs <= 0) {
      const timeoutError = new Error(
        "Masa permintaan Gemini telah tamat."
      );
      timeoutError.status = 504;
      throw timeoutError;
    }

    const controller = new AbortController();
    const attemptTimeoutMs = Math.min(25 * 1000, remainingMs);
    const timeoutId = setTimeout(
      () => controller.abort(),
      attemptTimeoutMs
    );

    try {
      return await ai.models.generateContent({
        ...options,
        config: {
          ...options.config,
          abortSignal: controller.signal,
        },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        const timeoutError = new Error(
          "Masa permintaan Gemini telah tamat."
        );
        timeoutError.status = 504;
        throw timeoutError;
      }
      if (Number(error?.status ?? error?.code) !== 503 || attempt === 3) throw error;
      console.log("Gemini 503: Percubaan semula " + attempt);
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
