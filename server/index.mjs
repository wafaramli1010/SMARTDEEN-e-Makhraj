import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import {
  normalizeArabicLetter,
  reconcilePairAssessment,
} from "./pairAssessment.mjs";

dotenv.config({ path: ".env.local" });

const app = express();
const PORT = 3001;
const HOST = "127.0.0.1";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("GEMINI_API_KEY tidak dijumpai.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],
  })
);

app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend e-Makhraj sedang berjalan.",
    apiKeyConfigured: true,
  });
});

app.get("/api/models", async (req, res) => {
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
app.post("/api/assess-audio", async (req, res) => {
  const {
    audioBase64,
    mimeType,
    module,
    target,
    guidance = "",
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
    guidance.length > 4000
  ) {
    return res.status(400).json({
      success: false,
      message: "Data audio atau sasaran tidak sah.",
    });
  }

  const moduleInstructions = {
    semak:
      "Nilai bunyi huruf sasaran dan ciri sebutannya.",
    keliru:
      "Periksa sama ada bunyi sasaran keliru dengan huruf lain.",
    fatihah:
      "Periksa bacaan ayat, kalimah tertinggal dan kesalahan sebutan yang ketara.",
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
  "feedback": "Maklum balas",
  "suggestion": "Cadangan penambahbaikan"
}

Penilaian ini ialah anggaran prototaip AI,
bukan pengesahan ketepatan makhraj oleh guru tajwid.
`;

  try {
    const response = await generateWithRetry({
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

    const result = JSON.parse(response.text ?? "{}");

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

    if (
      !validClassification ||
      !validScore ||
      typeof result.feedback !== "string" ||
      typeof result.suggestion !== "string"
    ) {
      throw new Error("Respons penilaian tidak sah.");
    }

    return res.json({
      success: true,
      source: "gemini-audio",
      model: "gemini-3.5-flash-lite",
      score: result.score,
      classification: result.classification,
      feedback: result.feedback,
      suggestion: result.suggestion,
      disclaimer:
        "Penilaian prototaip AI, bukan pengesahan guru tajwid.",
    });
  } catch (error) {
    console.error(
      "Analisis Gemini gagal:",
      error.status ?? "unknown"
    );

    return res.status(502).json({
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
Pengguna mungkin menyebut nama huruf, bukan bunyi huruf secara terasing.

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
- Jangan tandakan recognitionKind "letter-name" melainkan
  nama huruf dapat dikenal pasti daripada keseluruhan rakaman.
- Bagi bunyi huruf yang dikenal pasti tanpa nama huruf penuh,
  gunakan recognitionKind "letter-sound" dan spokenName null.
- Jangan meneka jika bunyi tidak jelas.
- Jika senyap atau hanya hingar, gunakan "no-speech".
- Jika terdapat bunyi tetapi huruf tidak dapat
  dikenal pasti, gunakan "uncertain".
- Jika huruf dapat dikenal pasti, gunakan "recognized".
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
            item.recognitionKind === "letter-name"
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

app.post("/api/assess-pair", async (req, res) => {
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
    });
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

Jika pengguna menyebut nama huruf sasaran, nilai identiti
nama itu berdasarkan keseluruhan sebutan. Alif (ا) dan
Hamzah (ء) ialah huruf berasingan; jangan menganggap bunyi
glotal pada awal nama "Alif" sebagai bukti bahawa sasaran
sebenarnya Hamzah. Jika nama atau identiti tidak jelas,
gunakan "not-evaluated".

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
    "feedback": "",
    "suggestion": ""
  },
  "right": {
    "score": null,
    "classification": "not-evaluated",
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
bukan sebagai fakta yang pasti.

Jika huruf yang dikenal pasti berbeza daripada sasaran,
periksa semula audio dan nilai ketidakpadanan tersebut.

Jangan memberikan status accurate semata-mata
kerana huruf sasaran diberikan.

Jika bukti bercanggah atau tidak mencukupi,
gunakan not-evaluated dan score null.

Jika huruf sepadan, teruskan menilai ciri bunyi
yang boleh didengar. Jangan memberikan markah
100 secara automatik.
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
      disclaimer:
        "Penilaian prototaip AI, bukan pengesahan guru tajwid.",
    });
  } catch (error) {
    console.error("Analisis pasangan Gemini gagal:", {
  status: error.status ?? "unknown",
  name: error.name,
  message: String(error.message ?? "")
    .replaceAll(apiKey, "[REDACTED]"),
});

    return res.status(502).json({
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
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await ai.models.generateContent(options);
    } catch (error) {
      if (Number(error?.status ?? error?.code) !== 503 || attempt === 3) throw error;
      console.log("Gemini 503: Percubaan semula " + attempt);
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  }
}
