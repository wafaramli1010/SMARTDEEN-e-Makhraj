
import { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft, Settings, Mic, Check, X, Award,
  Volume2, Square, Loader2, AudioLines,
} from 'lucide-react';

import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';

import {
  startAudioRecording,
  createAudioPlaybackManager,
  revokeAudioUrl,
  type AudioRecordingController,
  type RecordedAudioResult,
} from '../lib/audioEngine';

import {
  assessPairWithGemini,
  type GeminiPairAssessmentResult,
  type PairLetterAssessment,
  type PairClassification,
} from '../lib/geminiPairAssessment';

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
  userId: string;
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

type Side = 'left' | 'right';

type PairRecordings = Record<
  Side,
  RecordedAudioResult | null
>;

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

function classificationLabel(value: PairClassification) {
  if (value === 'accurate') return 'Sebutan Sepadan';
  if (value === 'inaccurate') return 'Sebutan Kurang Sepadan';
  return 'Tidak Dinilai';
}

function classificationStyle(value: PairClassification) {
  if (value === 'accurate') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }

  if (value === 'inaccurate') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }

  return 'bg-slate-100 text-slate-600 border-slate-200';
}

export default function KeliruRoute({
  userId,
  onBack,
  onNavigateToSettings,
}: KeliruProps) {
  const [selectedId, setSelectedId] = useState('ain-alif');

  const [recordings, setRecordings] = useState<PairRecordings>({
    left: null,
    right: null,
  });

  const [recordingSide, setRecordingSide] =
    useState<Side | null>(null);

  const [voiceLevel, setVoiceLevel] = useState(0);
  const [playingSide, setPlayingSide] =
    useState<Side | null>(null);

  const [isAssessing, setIsAssessing] = useState(false);
  const [assessment, setAssessment] =
    useState<GeminiPairAssessmentResult | null>(null);

  const [showResultModal, setShowResultModal] =
    useState(false);

  const [recordSaveError, setRecordSaveError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const controllerRef =
    useRef<AudioRecordingController | null>(null);

  const recordingsRef = useRef<PairRecordings>({
    left: null,
    right: null,
  });

  const recordingSideRef = useRef<Side | null>(null);
  const assessingRef = useRef(false);
  const sessionRef = useRef(0);

  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const playbackRef = useRef(
    createAudioPlaybackManager()
  );

  const leftVideoRef = useRef<HTMLVideoElement | null>(null);
  const rightVideoRef = useRef<HTMLVideoElement | null>(null);

  const activePair =
    confusingPairs.find((pair) => pair.id === selectedId)
    || confusingPairs[0];

  const bothRecorded =
    recordings.left !== null &&
    recordings.right !== null;

  const busy = recordingSide !== null || isAssessing;

  function pauseVideos() {
    leftVideoRef.current?.pause();
    rightVideoRef.current?.pause();
  }

  function stopPlayback() {
    playbackRef.current.stop();
    setPlayingSide(null);
  }

  function cleanupResources() {
    sessionRef.current += 1;

    controllerRef.current?.cancel();
    controllerRef.current = null;

    recordingSideRef.current = null;
    assessingRef.current = false;

    abortRef.current?.abort();
    abortRef.current = null;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    playbackRef.current.stop();
    pauseVideos();

    revokeAudioUrl(recordingsRef.current.left?.audioUrl);
    revokeAudioUrl(recordingsRef.current.right?.audioUrl);

    recordingsRef.current = {
      left: null,
      right: null,
    };
  }

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, []);

  function resetExercise() {
    cleanupResources();

    setRecordings({
      left: null,
      right: null,
    });

    setRecordingSide(null);
    setPlayingSide(null);
    setVoiceLevel(0);
    setIsAssessing(false);
    setAssessment(null);
    setShowResultModal(false);
    setErrorMessage('');
  }

  function handleSelectPair(id: string) {
    if (id === selectedId) return;

    resetExercise();
    setSelectedId(id);
  }

  function handleRecord(side: Side) {
    if (assessingRef.current) return;

    if (recordingSideRef.current === side) {
      controllerRef.current?.stop();
      return;
    }

    if (recordingSideRef.current !== null) return;

    stopPlayback();
    pauseVideos();

    setErrorMessage('');
    setRecordSaveError('');
    setAssessment(null);
    setShowResultModal(false);
    setVoiceLevel(0);

    const session = ++sessionRef.current;

    recordingSideRef.current = side;
    setRecordingSide(side);

    controllerRef.current = startAudioRecording({
      maxDurationMs: 4500,
      soundActivityThreshold: 16,

      onLevelChange: (level) => {
        if (session !== sessionRef.current) return;
        setVoiceLevel(level);
      },

      onComplete: (result) => {
        if (session !== sessionRef.current) {
          revokeAudioUrl(result.audioUrl);
          return;
        }

        revokeAudioUrl(
          recordingsRef.current[side]?.audioUrl
        );

        const updated = {
          ...recordingsRef.current,
          [side]: result,
        };

        recordingsRef.current = updated;
        setRecordings(updated);

        controllerRef.current = null;
        recordingSideRef.current = null;

        setRecordingSide(null);
        setVoiceLevel(0);
      },

      onError: (error) => {
        if (session !== sessionRef.current) return;

        controllerRef.current = null;
        recordingSideRef.current = null;

        setRecordingSide(null);
        setVoiceLevel(0);
        setErrorMessage(error.message);
      },
    });
  }

  function handlePlayback(side: Side) {
    if (
      recordingSideRef.current !== null ||
      assessingRef.current
    ) {
      return;
    }

    const recording = recordingsRef.current[side];

    if (!recording) return;

    if (playingSide === side) {
      stopPlayback();
      return;
    }

    pauseVideos();
    setErrorMessage('');
    setPlayingSide(side);

    playbackRef.current.play(recording.audioUrl, {
      onEnded: () => setPlayingSide(null),

      onError: () => {
        setPlayingSide(null);
        setErrorMessage(
          'Rakaman tidak dapat dimainkan. Sila rakam semula.'
        );
      },
    });
  }

  function handleVideoPlay(side: Side) {
    const currentVideo =
      side === 'left'
        ? leftVideoRef.current
        : rightVideoRef.current;

    if (
      recordingSideRef.current !== null ||
      assessingRef.current
    ) {
      currentVideo?.pause();
      return;
    }

    stopPlayback();

    if (side === 'left') {
      rightVideoRef.current?.pause();
    } else {
      leftVideoRef.current?.pause();
    }
  }

  async function handleCompare() {
    if (
      assessingRef.current ||
      recordingSideRef.current !== null
    ) {
      return;
    }

    const left = recordingsRef.current.left;
    const right = recordingsRef.current.right;

    if (!left || !right) {
      setErrorMessage(
        'Sila lengkapkan kedua-dua rakaman dahulu.'
      );
      return;
    }

    const consent = window.confirm(
      'Kedua-dua rakaman suara anda akan dihantar ke perkhidmatan Google Gemini untuk penilaian AI. Teruskan?'
    );

    if (!consent) return;

    stopPlayback();
    pauseVideos();

    setErrorMessage('');
    setRecordSaveError('');
    setAssessment(null);
    setShowResultModal(false);

    assessingRef.current = true;
    setIsAssessing(true);

    const session = ++sessionRef.current;
    const abort = new AbortController();

    abortRef.current = abort;

    const timeout = window.setTimeout(() => {
      abort.abort();
    }, 120000);

    timeoutRef.current = timeout;

    const pair = activePair;

    try {
      const result = await assessPairWithGemini({
        left: {
          recording: left,
          target: `${pair.left.char} (${pair.left.label})`,
        },
        right: {
          recording: right,
          target: `${pair.right.char} (${pair.right.label})`,
        },
        guidance: `
          Pasangan: ${pair.title}.
          ${pair.subtitle}
          Huruf pertama: ${pair.left.char}.
          Makhraj: ${pair.left.makhraj}.
          ${pair.left.note}
          Huruf kedua: ${pair.right.char}.
          Makhraj: ${pair.right.makhraj}.
          ${pair.right.note}
          ${pair.tipGood}
          ${pair.tipAvoid}
        `,
        signal: abort.signal,
      });

      if (session !== sessionRef.current) return;

      setAssessment(result);
      setShowResultModal(true);

      if (
        result.classification !== 'not-evaluated' &&
        result.score !== null
      ) {
        try {
          addRekodEntry(userId, {
            category: 'keliru',
            title: `Pasangan Keliru: ${pair.title}`,
            score: result.score,
            status:
              result.classification === 'accurate'
                ? 'Sebutan Sepadan'
                : 'Sebutan Kurang Sepadan',
            detail:
              `${pair.left.label}: ${result.left.score}%. ` +
              `${pair.right.label}: ${result.right.score}%. ` +
              `${result.comparison} ` +
              `Cadangan: ${result.suggestion}`,
          });
        } catch (saveError) {
          console.error('Gagal menyimpan rekod Pasangan Keliru:', saveError);
          setRecordSaveError('Penilaian selesai, tetapi rekod tidak dapat disimpan.');
        }
      }
    } catch (error) {
      if (session !== sessionRef.current) return;

      setErrorMessage(
        abort.signal.aborted
          ? 'Penilaian mengambil masa terlalu lama. Sila cuba semula.'
          : error instanceof Error
            ? error.message
            : 'Penilaian AI gagal. Sila cuba semula.'
      );
    } finally {
      window.clearTimeout(timeout);

      if (session === sessionRef.current) {
        timeoutRef.current = null;
        abortRef.current = null;
        assessingRef.current = false;
        setIsAssessing(false);
      }
    }
  }

  function renderLetterCard(side: Side) {
    const letter = activePair[side];
    const recording = recordings[side];
    const isRecording = recordingSide === side;
    const isPlaying = playingSide === side;

    return (
      <div
        key={`${activePair.id}-${side}`}
        className="bg-purple-50/40 border border-purple-100 rounded-2xl p-2 space-y-2 text-center"
      >
        <div className="text-2xl font-serif font-black text-[#7c3aed] leading-none">
          {letter.char}
        </div>

        <div>
          <div className="text-[11px] font-extrabold text-slate-800 leading-tight">
            {letter.label}
          </div>

          <div className="text-[9px] font-semibold text-[#7c3aed] leading-tight">
            {letter.makhraj}
          </div>
        </div>

        <div className="w-full h-28 bg-slate-900 rounded-xl overflow-hidden border border-purple-200/80">
          <video
            ref={
              side === 'left'
                ? leftVideoRef
                : rightVideoRef
            }
            key={letter.videoSrc}
            src={letter.videoSrc}
            controls={!busy}
            playsInline
            preload="metadata"
            onPlay={() => handleVideoPlay(side)}
            className="w-full h-full object-cover"
          />
        </div>

        <p className="text-[9.5px] text-slate-600 font-medium leading-snug">
          {letter.note}
        </p>

        <button
          type="button"
          disabled={
            isAssessing ||
            (recordingSide !== null && !isRecording)
          }
          onClick={() => handleRecord(side)}
          className={`w-full min-h-9 py-2 px-1 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${
            isRecording
              ? 'bg-rose-500 text-white animate-pulse'
              : 'bg-[#7c3aed] text-white hover:bg-purple-700'
          }`}
        >
          {isRecording ? (
            <Square className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Mic className="w-3.5 h-3.5 shrink-0" />
          )}

          <span>
            {isRecording
              ? 'Henti Rakaman'
              : recording
                ? `Rakam Semula ${letter.label}`
                : `Rakam ${letter.label}`}
          </span>
        </button>

        {isRecording && (
          <div className="bg-white border border-purple-100 rounded-lg p-1.5 space-y-1">
            <div className="text-[9px] text-purple-700 font-semibold">
              {voiceLevel > 16
                ? 'Bunyi Dikesan'
                : 'Sila Sebut Huruf'}
            </div>

            <div className="h-1.5 bg-purple-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-600 rounded-full transition-all duration-75"
                style={{ width: `${voiceLevel}%` }}
              />
            </div>

            <div className="text-[8px] text-slate-500">
              Maksimum 4.5 saat
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!recording || busy}
          onClick={() => handlePlayback(side)}
          className="w-full min-h-8 py-1.5 px-1 bg-white border border-purple-200 rounded-xl text-[10px] text-purple-700 font-bold flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isPlaying ? (
            <Square className="w-3 h-3" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}

          {isPlaying ? 'Henti Audio' : 'Dengar Rakaman'}
        </button>

        <div
          className={`text-[9px] font-semibold ${
            recording
              ? 'text-emerald-600'
              : 'text-slate-400'
          }`}
        >
          {isRecording
            ? 'Sedang merakam...'
            : recording
              ? `✓ Rakaman tersedia (${(recording.durationMs / 1000).toFixed(1)}s)`
              : 'Belum dirakam'}
        </div>

        {recording &&
          !isRecording &&
          recording.soundActivityStatus === 'not-detected' && (
            <p className="text-[9px] text-amber-700">
              Bunyi kurang jelas. Cuba dengar atau rakam semula.
            </p>
          )}
      </div>
    );
  }

  function renderLetterResult(
    side: Side,
    result: PairLetterAssessment
  ) {
    const letter = activePair[side];

    return (
      <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-2 space-y-1.5">
        <div className="text-center">
          <div className="text-xl font-serif font-black text-purple-700">
            {letter.char}
          </div>

          <div className="text-[10px] font-bold text-slate-700">
            {letter.label}
          </div>

          <div className="text-xl font-black text-slate-800">
            {result.score === null
              ? '—'
              : `${Math.round(result.score)}%`}
          </div>

          <span
            className={`inline-block px-1.5 py-0.5 border rounded-full text-[8px] font-bold ${classificationStyle(result.classification)}`}
          >
            {classificationLabel(result.classification)}
          </span>
        </div>

        <p className="text-[10px] text-slate-700 leading-relaxed">
          {result.feedback}
        </p>

        <p className="text-[10px] text-purple-700 leading-relaxed">
          <strong>Cadangan:</strong> {result.suggestion}
        </p>

        <button
          type="button"
          onClick={() => handlePlayback(side)}
          className="w-full bg-white border border-purple-200 text-purple-700 rounded-lg py-1.5 text-[9px] font-bold flex items-center justify-center gap-1"
        >
          {playingSide === side ? (
            <Square className="w-3 h-3" />
          ) : (
            <Volume2 className="w-3 h-3" />
          )}

          {playingSide === side
            ? 'Henti Audio'
            : 'Dengar Rakaman'}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 px-3 py-2.5 space-y-2.5 select-none relative pb-4 overflow-hidden font-sans">

      {/* Latar belakang asal */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={bgImage}
          alt="Latar belakang aplikasi"
          className="w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-[#f8f3fc]/88 backdrop-blur-xs" />
      </div>

      <div className="relative z-10 space-y-2.5">

        {/* Header */}
        <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/80">
          <button
            type="button"
            onClick={() => {
              resetExercise();
              onBack?.();
            }}
            className="p-1 -ml-1 text-slate-800 hover:bg-purple-100/50 rounded-full transition"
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
              resetExercise();
              onNavigateToSettings?.();
            }}
            className="p-1.5 bg-purple-100/90 text-[#7c3aed] hover:bg-purple-200/80 rounded-full transition"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Pilihan pasangan */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
          {confusingPairs.map((pair) => (
            <button
              key={pair.id}
              type="button"
              onClick={() => handleSelectPair(pair.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition shrink-0 ${
                pair.id === activePair.id
                  ? 'bg-[#7c3aed] text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-purple-200 hover:bg-purple-50'
              }`}
            >
              {pair.tabLabel}
            </button>
          ))}
        </div>

        {/* Kad fokus perbezaan */}
        <div className="bg-white border border-purple-200 rounded-[26px] p-3 shadow-md space-y-2.5">
          <div className="text-center space-y-0.5">
            <span className="inline-block px-3 py-0.5 bg-purple-100/90 text-[#7c3aed] text-[9px] font-black uppercase tracking-wider rounded-full mb-1">
              FOKUS PERBEZAAN
            </span>

            <h2 className="text-sm font-black text-slate-800">
              {activePair.title}
            </h2>

            <p className="text-[10px] text-slate-600 font-medium leading-snug">
              {activePair.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {renderLetterCard('left')}
            {renderLetterCard('right')}
          </div>
        </div>

        {/* Petua dan butang perbandingan */}
        <div className="bg-white border border-purple-100 rounded-[26px] p-3.5 shadow-md space-y-2.5">
          <span className="text-xs font-extrabold text-slate-800 block">
            Petua Pantas:
          </span>

          <div className="space-y-1">
            <div className="flex items-start gap-2 text-[10.5px] text-slate-700 font-medium leading-snug">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>{activePair.tipGood}</span>
            </div>

            <div className="flex items-start gap-2 text-[10.5px] text-slate-700 font-medium leading-snug">
              <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <span>{activePair.tipAvoid}</span>
            </div>
          </div>

          <div className="bg-purple-50 border border-purple-100 rounded-xl p-2 text-[10px] text-purple-700 text-center font-medium">
            {Number(recordings.left !== null) +
              Number(recordings.right !== null)}
            /2 rakaman tersedia
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 rounded-xl p-2 text-[10px] text-rose-700 leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={!bothRecorded || busy}
            onClick={handleCompare}
            className="w-full py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAssessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <AudioLines className="w-4 h-4" />
            )}

            <span>
              {isAssessing
                ? 'AI Sedang Menilai...'
                : 'Bandingkan Kedua-dua Sebutan'}
            </span>
          </button>

          <p className="text-[9px] text-slate-500 text-center leading-relaxed">
            {isAssessing
              ? 'Sila tunggu sementara kedua-dua rakaman dianalisis.'
              : 'Rakam kedua-dua huruf secara berasingan sebelum penilaian AI.'}
          </p>

          {assessment && !isAssessing && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowResultModal(true)}
              className="w-full py-2 rounded-xl border border-purple-200 text-purple-700 font-bold text-[10px] disabled:opacity-40"
            >
              Lihat Keputusan Terakhir
            </button>
          )}

          <p className="text-[8.5px] text-slate-500 text-center">
            Penilaian ini merupakan anggaran AI berdasarkan rakaman suara. Ketepatan makhraj belum disahkan melalui kajian validasi dan tidak menggantikan bimbingan guru tajwid.
          </p>
        </div>
      </div>

      {/* Modal keputusan */}
      {showResultModal && assessment && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keputusan Pasangan Keliru"
            className="bg-white border-2 border-purple-200 rounded-[28px] p-4 w-full max-w-sm max-h-[90dvh] overflow-y-auto shadow-2xl space-y-3 relative"
          >
            <button
              type="button"
              aria-label="Tutup keputusan"
              onClick={() => {
                stopPlayback();
                setShowResultModal(false);
              }}
              className="absolute top-3 right-3 p-1 text-slate-400 hover:text-slate-600 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-purple-100 text-purple-700 rounded-2xl mx-auto flex items-center justify-center">
                <Award className="w-7 h-7" />
              </div>

              <div className="text-[10px] font-bold text-purple-600 uppercase">
                Keputusan Pasangan Keliru
              </div>

              <h3 className="text-sm font-black text-slate-800">
                {activePair.title}
              </h3>

              <div className="text-[10px] text-slate-500">
                Anggaran Penilaian AI
              </div>

              <div className="text-3xl font-black text-purple-700">
                {assessment.score === null
                  ? '—'
                  : `${assessment.score}%`}
              </div>

              <span
                className={`inline-block px-3 py-0.5 rounded-full border text-[10px] font-bold ${classificationStyle(assessment.classification)}`}
              >
                {assessment.classification === 'accurate'
                  ? 'Sebutan Sepadan'
                  : assessment.classification === 'inaccurate'
                    ? 'Sebutan Kurang Sepadan'
                    : 'Tidak Dinilai'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {renderLetterResult('left', assessment.left)}
              {renderLetterResult('right', assessment.right)}
            </div>

            <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 space-y-1">
              <h4 className="text-[11px] font-extrabold text-purple-700">
                Analisis Perbezaan Sebutan
              </h4>

              <p className="text-[11px] text-slate-700 leading-relaxed">
                {assessment.comparison}
              </p>
            </div>

            <div className="bg-white border border-purple-200 rounded-xl p-3 space-y-1">
              <h4 className="text-[11px] font-extrabold text-purple-700">
                Cadangan Penambahbaikan
              </h4>

              <p className="text-[11px] text-slate-700 leading-relaxed">
                {assessment.suggestion}
              </p>
            </div>

            <p className="text-[9px] text-slate-500 text-center leading-relaxed">
              {assessment.disclaimer}
            </p>

            {recordSaveError && (
              <p role="alert" className="text-[10px] text-amber-800 text-center">
                {recordSaveError}
              </p>
            )}

            {assessment.classification === 'not-evaluated' && (
              <p className="text-[9px] text-amber-700 text-center">
                Keputusan tidak disimpan dalam Rekod Pencapaian kerana penilaian belum lengkap.
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setShowResultModal(false);
              }}
              className="w-full py-2.5 bg-[#7c3aed] hover:bg-purple-700 text-white font-bold text-xs rounded-xl"
            >
              Teruskan Latihan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
