import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Settings, Mic, Check, X, Award } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';

import ainVideo from "../media/Ain'.mp4";
import alifVideo from '../media/alif.mp4';
import haPedasVideo from '../media/ha (pedas).mp4';
import haBesarVideo from '../media/ha besar.mp4';
import sinVideo from '../media/sin.mp4';
import sodVideo from '../media/Sod.mp4';
import taVideo from '../media/ta.mp4';
import thaVideo from '../media/tha.mp4';
import dalVideo from '../media/dal.mp4';
import dzalVideo from '../media/dzal.mp4';

interface KeliruProps {
  onBack?: () => void;
  onNavigateToSettings?: () => void;
}

interface PairSide {
  char: string;
  label: string;
  makhraj: string;
  note: string;
  videoSrc: string;
}

interface ConfusingPair {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  left: PairSide;
  right: PairSide;
  tipGood: string;
  tipAvoid: string;
}

const confusingPairs: ConfusingPair[] = [
  {
    id: 'ain-alif',
    tabLabel: 'ا vs ع',
    title: 'Ain vs Alif',
    subtitle: 'Perbezaan sebutan tengah kerongkong dan pangkal kerongkong.',
    left: {
      char: 'ع',
      label: 'Ain',
      makhraj: 'Tengah Kerongkong',
      note: 'Suara ditekan lembut di tengah tekak.',
      videoSrc: ainVideo,
    },
    right: {
      char: 'ا',
      label: 'Alif',
      makhraj: 'Pangkal Kerongkong',
      note: 'Sebutan jelas dan terbuka di pangkal kerongkong.',
      videoSrc: alifVideo,
    },
    tipGood: 'Ain perlukan aliran suara yang jelas dari tengah tekak.',
    tipAvoid: 'Jangan menyebut huruf Alif (ا) seperti bunyi Ain (ع) atau sebaliknya.',
  },
  {
    id: 'ha-pairs',
    tabLabel: 'هـ vs ح',
    title: 'Ha Nipis vs Ha Pedas',
    subtitle: 'Perbezaan hembusan udara pangkal kerongkong dan tengah kerongkong.',
    left: {
      char: 'ح',
      label: 'Ha (Pedas)',
      makhraj: 'Tengah Kerongkong',
      note: 'Hembusan nafas bersih dari tengah tekak.',
      videoSrc: haPedasVideo,
    },
    right: {
      char: 'هـ',
      label: 'Ha Nipis',
      makhraj: 'Pangkal Kerongkong',
      note: 'Nafas lembut di pangkal kerongkong.',
      videoSrc: haBesarVideo,
    },
    tipGood: 'Ha pedas (ح) keluar jelas dari tengah kerongkong tanpa berkahak.',
    tipAvoid: 'Jangan menyamakan Ha nipis (هـ) dengan Ha pedas (ح).',
  },
  {
    id: 'sin-sad',
    tabLabel: 'س vs ص',
    title: 'Sin vs Sad',
    subtitle: 'Perbezaan sifat nipis dan tebal pada hujung lidah.',
    left: {
      char: 'ص',
      label: 'Sad',
      makhraj: 'Hujung Lidah & Gigi Bawah',
      note: 'Sebutan tebal (isti’la) dan berdesir.',
      videoSrc: sodVideo,
    },
    right: {
      char: 'س',
      label: 'Sin',
      makhraj: 'Hujung Lidah & Gigi Bawah',
      note: 'Sebutan nipis dan desiran lembut.',
      videoSrc: sinVideo,
    },
    tipGood: 'Angkat pangkal lidah untuk menghasilkan tebal pada huruf ص.',
    tipAvoid: 'Jangan menebalkan pangkal lidah ketika membaca س.',
  },
  {
    id: 'ta-tha',
    tabLabel: 'ت vs ث',
    title: 'Ta vs Tha',
    subtitle: 'Perbezaan gusi gigi atas dan hujung lidah dengan gigi kacip.',
    left: {
      char: 'ت',
      label: 'Ta',
      makhraj: 'Gusi Gigi Kacip Atas',
      note: 'Sentuhan pada gusi gigi atas secara nipis.',
      videoSrc: taVideo,
    },
    right: {
      char: 'ث',
      label: 'Tha',
      makhraj: 'Hujung Lidah & Gigi Kacip',
      note: 'Hujung lidah sedikit keluar dengan desiran.',
      videoSrc: thaVideo,
    },
    tipGood: 'Keluarkan sedikit hujung lidah dengan lembut untuk huruf ث.',
    tipAvoid: 'Jangan menyebut ث seperti ت biasa.',
  },
  {
    id: 'dal-dzal',
    tabLabel: 'د vs ذ',
    title: 'Dal vs Dzal',
    subtitle: 'Perbezaan gusi gigi atas dan hujung lidah di hujung gigi kacip.',
    left: {
      char: 'ذ',
      label: 'Dzal',
      makhraj: 'Hujung Lidah & Gigi Kacip',
      note: 'Bersuara dan lembut di hujung gigi.',
      videoSrc: dzalVideo,
    },
    right: {
      char: 'د',
      label: 'Dal',
      makhraj: 'Gusi Gigi Kacip Atas',
      note: 'Tekan pada gusi dengan qalqalah jelas.',
      videoSrc: dalVideo,
    },
    tipGood: 'Jaga perbezaan makhraj ذ dan د pada setiap sebutan.',
    tipAvoid: 'Jangan tertukar bunyi ذ dengan zai (ز) atau dal (د).',
  },
];

const VOICE_ACTIVE_THRESHOLD = 15;

export default function KeliruRoute({ onBack, onNavigateToSettings }: KeliruProps) {
  const [selectedId, setSelectedId] = useState<string>('ain-alif');
  const [isTrying, setIsTrying] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [peakLevel, setPeakLevel] = useState<number>(0);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [resultInfo, setResultInfo] = useState<{
    title: string;
    score: number;
    status: string;
    feedback: string;
  }>({
    title: '',
    score: 0,
    status: '',
    feedback: '',
  });

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const voicedSamplesRef = useRef<number>(0);
  const totalSamplesRef = useRef<number>(0);
  const peakRef = useRef<number>(0);
  const finishingRef = useRef<boolean>(false);

  const activePair =
    confusingPairs.find((p) => p.id === selectedId) || confusingPairs[0];

  const cleanupAudio = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setVoiceLevel(0);
  };

  const finishTryCompare = (pair: ConfusingPair) => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    const total = totalSamplesRef.current;
    const voiced = voicedSamplesRef.current;
    const peak = peakRef.current;
    const activePercent = total > 0 ? Math.round((voiced / total) * 100) : 0;

    let score = 55;
    let status = 'Suara Kurang Jelas';
    let feedback = `Paras puncak ${peak}% (${activePercent}% aktif). Cuba sebut perbandingan ${pair.left.char} dan ${pair.right.char} dengan jelas dekat mikrofon.`;

    if (total > 0 && voiced >= 3 && peak >= VOICE_ACTIVE_THRESHOLD) {
      const coverageScore = Math.min(1, voiced / Math.max(1, total * 0.14));
      const clarityScore = Math.min(1, peak / 45);
      score = Math.min(98, Math.max(70, Math.round((coverageScore * 0.55 + clarityScore * 0.45) * 100)));

      if (score >= 90) {
        status = 'Perbezaan Jelas';
        feedback = `Latihan perbandingan ${pair.title} dikesan jelas (${activePercent}% aktif, puncak ${peak}%). ${pair.tipGood}`;
      } else {
        status = 'Perlu Latihan Lanjut';
        feedback = `Latihan ${pair.title} dikesan (${activePercent}% aktif, puncak ${peak}%). ${pair.tipGood} ${pair.tipAvoid}`;
      }
    }

    const title = `Pasangan Keliru: ${pair.title}`;

    addRekodEntry({
      category: 'keliru',
      title,
      score,
      status,
      detail: feedback,
    });

    cleanupAudio();
    setIsTrying(false);
    setResultInfo({ title, score, status, feedback });
    setShowResultModal(true);
  };

  useEffect(() => {
    return () => {
      finishingRef.current = true;
      cleanupAudio();
    };
  }, []);

  const handleSelectPair = (id: string) => {
    if (isTrying) {
      finishingRef.current = true;
      cleanupAudio();
      setIsTrying(false);
    }
    setSelectedId(id);
  };

  const handleToggleTry = () => {
    if (isTrying) {
      finishTryCompare(activePair);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Mikrofon tidak disokong pada persekitaran ini.');
      return;
    }

    finishingRef.current = false;
    voicedSamplesRef.current = 0;
    totalSamplesRef.current = 0;
    peakRef.current = 0;
    setPeakLevel(0);

    navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      .then(async (stream) => {
        streamRef.current = stream;

        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

        if (AudioContextCtor) {
          const ctx = new AudioContextCtor();
          audioContextRef.current = ctx;

          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }

          const source = ctx.createMediaStreamSource(stream);
          const highPass = ctx.createBiquadFilter();
          highPass.type = 'highpass';
          highPass.frequency.value = 180;

          const lowPass = ctx.createBiquadFilter();
          lowPass.type = 'lowpass';
          lowPass.frequency.value = 3400;

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          analyser.smoothingTimeConstant = 0.65;

          source.connect(highPass);
          highPass.connect(lowPass);
          lowPass.connect(analyser);

          const timeData = new Uint8Array(analyser.frequencyBinCount);
          const freqData = new Uint8Array(analyser.frequencyBinCount);

          const loop = () => {
            if (finishingRef.current) return;

            analyser.getByteTimeDomainData(timeData);
            analyser.getByteFrequencyData(freqData);

            let sumSq = 0;
            for (let i = 0; i < timeData.length; i++) {
              const n = (timeData[i] - 128) / 128;
              sumSq += n * n;
            }
            const timeLvl = Math.min(100, Math.round(Math.sqrt(sumSq / timeData.length) * 450));

            let freqSum = 0;
            for (let i = 0; i < freqData.length; i++) {
              freqSum += freqData[i];
            }
            const freqLvl = Math.min(100, Math.round((freqSum / freqData.length / 128) * 140));

            const lvl = Math.max(timeLvl, freqLvl);

            totalSamplesRef.current += 1;
            if (lvl > VOICE_ACTIVE_THRESHOLD) {
              voicedSamplesRef.current += 1;
            }
            if (lvl > peakRef.current) {
              peakRef.current = lvl;
              setPeakLevel(lvl);
            }

            setVoiceLevel(lvl);
            rafIdRef.current = window.requestAnimationFrame(loop);
          };

          loop();
        }

        setIsTrying(true);

        timerRef.current = window.setTimeout(() => {
          finishTryCompare(activePair);
        }, 5000);
      })
      .catch(() => {
        cleanupAudio();
        setIsTrying(false);
        setResultInfo({
          title: `Pasangan Keliru: ${activePair.title}`,
          score: 55,
          status: 'Mikrofon Tidak Dibenarkan',
          feedback: 'Sila benarkan akses mikrofon pada browser atau tetapan peranti untuk menguji sebutan.',
        });
        setShowResultModal(true);
      });
  };

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 px-3 py-2.5 space-y-2.5 select-none relative pb-4 overflow-hidden font-sans">
      {/* 🖼️ LATAR BELAKANG */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={bgImage}
          alt="Latar belakang aplikasi"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#f8f3fc]/88 backdrop-blur-xs" />
      </div>

      {/* KANDUNGAN UTAMA */}
      <div className="relative z-10 space-y-2.5">
        {/* Header Atas */}
        <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/80">
          <button
            type="button"
            onClick={() => {
              finishingRef.current = true;
              cleanupAudio();
              onBack?.();
            }}
            className="p-1 -ml-1 text-slate-800 hover:bg-purple-100/50 rounded-full transition cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center flex-1">
            <span className="text-base font-black text-[#7c3aed] tracking-tight block leading-tight">
              Pasangan Keliru
            </span>
            <span className="text-[9px] font-bold text-slate-900 uppercase tracking-wider block">
              Bandingkan Sebutan Huruf Yang Hampir Serupa
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              finishingRef.current = true;
              cleanupAudio();
              onNavigateToSettings?.();
            }}
            className="p-1.5 bg-purple-100/90 text-[#7c3aed] hover:bg-purple-200/80 rounded-full transition cursor-pointer"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Pilihan Pasangan Huruf */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
          {confusingPairs.map((pair) => {
            const active = pair.id === activePair.id;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => handleSelectPair(pair.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition flex-shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#7c3aed] text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-purple-200 hover:bg-purple-50'
                }`}
              >
                {pair.tabLabel}
              </button>
            );
          })}
        </div>

        {/* Kad Fokus Perbezaan + Dua Kad Video Rujukan */}
        <div className="bg-white border border-purple-200 rounded-[26px] p-3 shadow-md space-y-2.5">
          <div className="text-center space-y-0.5">
            <span className="inline-block px-3 py-0.5 bg-purple-100/90 text-[#7c3aed] text-[9px] font-black uppercase tracking-wider rounded-full mb-1">
              FOKUS PERBEZAAN
            </span>
            <h2 className="text-sm font-black text-slate-800">{activePair.title}</h2>
            <p className="text-[10px] text-slate-600 font-medium leading-snug">
              {activePair.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Kad Huruf Kiri */}
            <div className="bg-purple-50/40 border border-purple-100 rounded-2xl p-1.5 space-y-1.5 text-center">
              <div className="text-xl font-serif font-black text-[#7c3aed] leading-none">
                {activePair.left.char}
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-slate-800 leading-tight">
                  {activePair.left.label}
                </div>
                <div className="text-[9px] font-semibold text-[#7c3aed] leading-tight">
                  {activePair.left.makhraj}
                </div>
              </div>

              <div className="w-full h-28 bg-slate-900 rounded-xl overflow-hidden border border-purple-200/80">
                <video
                  key={activePair.left.videoSrc}
                  src={activePair.left.videoSrc}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="text-[9.5px] text-slate-600 font-medium leading-snug px-0.5">
                {activePair.left.note}
              </p>
            </div>

            {/* Kad Huruf Kanan */}
            <div className="bg-purple-50/40 border border-purple-100 rounded-2xl p-1.5 space-y-1.5 text-center">
              <div className="text-xl font-serif font-black text-[#7c3aed] leading-none">
                {activePair.right.char}
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-slate-800 leading-tight">
                  {activePair.right.label}
                </div>
                <div className="text-[9px] font-semibold text-[#7c3aed] leading-tight">
                  {activePair.right.makhraj}
                </div>
              </div>

              <div className="w-full h-28 bg-slate-900 rounded-xl overflow-hidden border border-purple-200/80">
                <video
                  key={activePair.right.videoSrc}
                  src={activePair.right.videoSrc}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="text-[9.5px] text-slate-600 font-medium leading-snug px-0.5">
                {activePair.right.note}
              </p>
            </div>
          </div>
        </div>

        {/* Kad Petua Pantas & Butang Mula Cuba Bezakan */}
        <div className="bg-white border border-purple-100 rounded-[26px] p-3.5 shadow-md space-y-2">
          <span className="text-xs font-extrabold text-slate-800 block leading-none">
            Petua Pantas:
          </span>

          <div className="space-y-1">
            <div className="flex items-start gap-2 text-[10.5px] text-slate-700 font-medium leading-snug">
              <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>{activePair.tipGood}</span>
            </div>
            <div className="flex items-start gap-2 text-[10.5px] text-slate-700 font-medium leading-snug">
              <X className="w-3.5 h-3.5 text-rose-500 flex-shrink-0 mt-0.5" />
              <span>{activePair.tipAvoid}</span>
            </div>
          </div>

          {isTrying && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7c3aed]">
                <span>
                  {voiceLevel > VOICE_ACTIVE_THRESHOLD
                    ? 'Suara Sedang Dikesan!'
                    : 'Cuba Sebut & Bezakan Kedua Huruf...'}
                </span>
                <span>
                  {voiceLevel}% (Puncak: {peakLevel}%)
                </span>
              </div>
              <div className="w-full h-1.5 bg-purple-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 rounded-full ${
                    voiceLevel > VOICE_ACTIVE_THRESHOLD ? 'bg-emerald-500' : 'bg-[#7c3aed]'
                  }`}
                  style={{ width: `${Math.max(voiceLevel, voiceLevel > VOICE_ACTIVE_THRESHOLD ? 8 : 0)}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleTry}
            className={`w-full py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              isTrying
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white active:scale-[0.98]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>
              {isTrying
                ? 'Sedang Merakam Perbandingan (Tekan untuk Henti)...'
                : 'Mula Cuba Bezakan'}
            </span>
          </button>
        </div>
      </div>

      {/* Modal Keputusan Latihan Pasangan Keliru */}
      {showResultModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-2 border-purple-200 rounded-[32px] p-5 w-full max-w-xs shadow-2xl space-y-4 text-center relative">
            <button
              type="button"
              onClick={() => setShowResultModal(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 bg-purple-100 text-[#7c3aed] rounded-2xl mx-auto flex items-center justify-center shadow-inner border border-purple-200">
              <Award className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                {resultInfo.title}
              </span>
              <h3 className="text-2xl font-black text-slate-800">{resultInfo.score}%</h3>
              <span className="inline-block px-3 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
                {resultInfo.status}
              </span>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 text-[11px] text-slate-700 font-medium leading-relaxed text-left">
              {resultInfo.feedback}
            </div>

            <button
              type="button"
              onClick={() => setShowResultModal(false)}
              className="w-full py-2.5 bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs rounded-xl shadow-md transition active:scale-95 cursor-pointer"
            >
              Teruskan Latihan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}