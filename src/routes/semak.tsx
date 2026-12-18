import { useState, useRef, useEffect, type ReactNode } from 'react';
import { ArrowLeft, Settings, Mic, Volume2, CheckCircle2, AlertCircle, Award, X } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import {
  startAudioRecording,
  createAudioPlaybackManager,
  revokeAudioUrl,
  type AudioRecordingController,
  type AudioPlaybackManager,
  type RecordedAudioResult,
  type SoundActivityStatus,
} from '../lib/audioEngine';

import { assessAudioWithGemini, type GeminiAssessmentResult } from '../lib/geminiAssessment';
import { addRekodEntry } from '../lib/rekodStore';
interface SemakProps {
  userId: string;
  onBack?: () => void;
  onNavigateToSettings?: () => void;
}

interface HurufItem {
  id: string;
  char: string;
  name: string;
  makhraj: string;
  guide: string;
  audioSrc: string;
  errorAudioSrc?: string;
}

const ITALIC_TERMS = [
  'Asy-Syafatain',
  'Aqsa Al-Halq',
  'Wastul Halq',
  'Adnal Halq',
  'jahr',
  'qalqalah',
  'sukun',
  'isti’la',
  "isti'la",
  'safir',
  'tafasyi',
  'ghunnah',
];

function renderItalicTerms(text: string): ReactNode {
  const escapedTerms = ITALIC_TERMS.map((term) =>
    term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const regex = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) => {
    const isItalicTerm = ITALIC_TERMS.some(
      (term) => term.toLowerCase() === part.toLowerCase()
    );
    if (isItalicTerm) {
      return (
        <em key={index} className="italic">
          {part}
        </em>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

const semuaHurufHijaiyah: HurufItem[] = [
  { id: 'alif', char: 'ا', name: 'Alif / Hamzah', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan bersih dan jelas dari pangkal kerongkong tanpa bunyi sengau.', audioSrc: '/media/rujukan/huruf/betul/alif.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/alif salah.mp3' },
  { id: 'ba', char: 'ب', name: 'Ba', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan sempurna dan kekalkan sifat jahr serta qalqalah bila sukun.', audioSrc: '/media/rujukan/huruf/betul/ba.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ba salah.mp3' },
  { id: 'ta', char: 'ت', name: 'Ta', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sentuhkan hujung lidah pada pangkal gigi kacip atas secara nipis dengan hembusan lembut.', audioSrc: '/media/rujukan/huruf/betul/ta.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ta salah.mp3' },
  { id: 'tha', char: 'ث', name: 'Tha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Keluarkan sedikit hujung lidah di antara gigi kacip atas dan bawah dengan desiran halus.', audioSrc: '/media/rujukan/huruf/betul/tha.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/tsa salah.mp3' },
  { id: 'jim', char: 'ج', name: 'Jim', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Tekan tengah lidah ke langit-langit atas dengan jelas dan mantap.', audioSrc: '/media/rujukan/huruf/betul/jim.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/jim salah.mp3' },
  { id: 'ha-pedas', char: 'ح', name: 'Ha (Pedas)', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Keluarkan nafas bersih dan halus dari tengah tekak tanpa bunyi berkahak.', audioSrc: '/media/rujukan/huruf/betul/ha (pedas).mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ha (pedas) salah.mp3' },
  { id: 'kha', char: 'خ', name: 'Kha', makhraj: 'Pangkal Kerongkong (Adnal Halq)', guide: 'Sebut dengan tebal (isti’la) dan geseran di bahagian atas kerongkong.', audioSrc: '/media/rujukan/huruf/betul/kha.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/kha salah.mp3' },
  { id: 'dal', char: 'د', name: 'Dal', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Tekan hujung lidah pada gusi atas dengan jelas dan lantunan qalqalah yang terkawal.', audioSrc: '/media/rujukan/huruf/betul/dal.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/dal salah.mp3' },
  { id: 'dhal', char: 'ذ', name: 'Dzal', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Hujung lidah menyentuh hujung gigi kacip atas secara lembut dan bersuara.', audioSrc: '/media/rujukan/huruf/betul/dzal.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/dzal salah.mp3' },
  { id: 'ra', char: 'ر', name: 'Ra', makhraj: 'Hujung Lidah & Gusi Depan', guide: 'Getarkan hujung lidah sekali sahaja secara ringan dan perhatikan hukum tebal atau nipis.', audioSrc: '/media/rujukan/huruf/betul/ra.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ra salah.mp3' },
  { id: 'zai', char: 'ز', name: 'Zai', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Hasilkan bunyi desiran (safir) yang jelas dan bersuara dari hujung lidah.', audioSrc: '/media/rujukan/huruf/betul/zai.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/zai salah.mp3' },
  { id: 'sin', char: 'س', name: 'Sin', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Sebut dengan nipis dan desiran halus yang rata tanpa menebalkan pangkal lidah.', audioSrc: '/media/rujukan/huruf/betul/sin.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/sin salah.mp3' },
  { id: 'shin', char: 'ش', name: 'Shin', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Sebarkan angin di tengah lidah dengan sifat tafasyi yang jelas.', audioSrc: '/media/rujukan/huruf/betul/shin.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/shin salah.mp3' },
  { id: 'sad', char: 'ص', name: 'Sad', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Angkat pangkal lidah untuk sifat tebal (isti’la) bersama desiran yang jelas.', audioSrc: '/media/rujukan/huruf/betul/Sod.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/sad salah.mp3' },
  { id: 'dad', char: 'ض', name: 'Dhad', makhraj: 'Tepi Lidah & Geraham Atas', guide: 'Tekan tepi lidah pada gigi geraham atas dengan penuh ketebalan dan kawalan.', audioSrc: '/media/rujukan/huruf/betul/Dhod.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/dhad salah.mp3' },
  { id: 'tho', char: 'ط', name: 'Tho', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan tebal (isti’la) dan kuat tanpa angin berlebihan.', audioSrc: '/media/rujukan/huruf/betul/Tho.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/tho salah.mp3' },
  { id: 'zo', char: 'ظ', name: 'Zha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Kekalkan sifat tebal (isti’la) sambil hujung lidah menyentuh hujung gigi atas.', audioSrc: '/media/rujukan/huruf/betul/Zo.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/zo salah.mp3' },
  { id: 'ain', char: 'ع', name: 'Ain', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Tekan tengah kerongkong secara tenang dan jelas tanpa bertukar menjadi Alif.', audioSrc: '/media/rujukan/huruf/betul/Ain.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ain salah .mp3' },
  { id: 'ghain', char: 'غ', name: 'Ghain', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan tebal dan geseran lembut di pangkal kerongkong.', audioSrc: "/media/rujukan/huruf/betul/g'ain.mp3", errorAudioSrc: '/media/rujukan/huruf/salah/ghain salah.mp3' },
  { id: 'fa', char: 'ف', name: 'Fa', makhraj: 'Bibir Bawah & Hujung Gigi Kacip Atas', guide: 'Letakkan hujung gigi kacip atas pada bahagian dalam bibir bawah dengan aliran udara.', audioSrc: '/media/rujukan/huruf/betul/fa.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/fa salah.mp3' },
  { id: 'qaf', char: 'ق', name: 'Qaf', makhraj: 'Pangkal Lidah & Langit-Langit Lembut', guide: 'Angkat pangkal lidah ke langit-langit lembut dengan sebutan tebal dan qalqalah.', audioSrc: '/media/rujukan/huruf/betul/qaf.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/qaf salah.mp3' },
  { id: 'kaf', char: 'ك', name: 'Kaf', makhraj: 'Pangkal Lidah & Langit-Langit Keras', guide: 'Sebut dengan nipis sedikit ke hadapan berbanding Qaf dan jelas.', audioSrc: '/media/rujukan/huruf/betul/kaf.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/kaf salah.mp3' },
  { id: 'lam', char: 'ل', name: 'Lam', makhraj: 'Tepi Lidah Hadapan & Gusi Atas', guide: 'Sentuhkan tepi lidah pada gusi atas dengan jelas dan lancar.', audioSrc: '/media/rujukan/huruf/betul/lam.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/lam salah.mp3' },
  { id: 'mim', char: 'م', name: 'Mim', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan jelas dan jaga dengung (ghunnah) bila bertasydid.', audioSrc: '/media/rujukan/huruf/betul/mim.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/mim salah.mp3' },
  { id: 'nun', char: 'ن', name: 'Nun', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan jelas dan pelihara dengung mengikut hukum tajwid.', audioSrc: '/media/rujukan/huruf/betul/nun.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/nun salah.mp3' },
  { id: 'wau', char: 'و', name: 'Wau', makhraj: 'Dua Bibir (Muncung)', guide: 'Bulatkan dua bibir ke hadapan tanpa menutup rapat.', audioSrc: '/media/rujukan/huruf/betul/wau.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/wau salah.mp3' },
  { id: 'ha-nipis', char: 'هـ', name: 'Ha', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Keluarkan nafas lembut dari pangkal kerongkong, bezakan daripada Ha pedas (ح).', audioSrc: '/media/rujukan/huruf/betul/ha besar.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ha (besar) salah.mp3' },
  { id: 'ya', char: 'ي', name: 'Ya', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Angkat tengah lidah ke arah langit-langit atas dengan sebutan jelas.', audioSrc: '/media/rujukan/huruf/betul/ya.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ya salah.mp3' },
];

const SOUND_ACTIVE_THRESHOLD = 16;

export default function SemakRoute({ userId, onBack, onNavigateToSettings }: SemakProps) {
  const [selectedId, setSelectedId] = useState<string>('ha-pedas');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [isSoundActive, setIsSoundActive] = useState<boolean>(false);
  const [isPlayingRef, setIsPlayingRef] = useState<boolean>(false);
  const [playingKind, setPlayingKind] = useState<'betul' | 'salah' | 'user' | null>(null);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudioResult | null>(null);

  const [isAssessing, setIsAssessing] = useState(false);
  const [assessment, setAssessment] = useState<GeminiAssessmentResult | null>(null);
  const assessmentAbortRef = useRef<AbortController | null>(null);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [recordSaveError, setRecordSaveError] = useState('');
  const [resultData, setResultData] = useState<{
    title: string;
    durationText: string;
    soundStatusText: string;
    soundActivityStatus: SoundActivityStatus | 'error';
    status: string;
    feedback: string;
  }>({
    title: '',
    durationText: '0.0 saat',
    soundStatusText: 'Tiada',
    soundActivityStatus: 'unavailable',
    status: '',
    feedback: '',
  });

  const playbackManagerRef = useRef<AudioPlaybackManager | null>(null);
  if (!playbackManagerRef.current) {
    playbackManagerRef.current = createAudioPlaybackManager();
  }

  const recordingControllerRef = useRef<AudioRecordingController | null>(null);
  const recordingSessionIdRef = useRef<number>(0);
  const recordedUrlRef = useRef<string | null>(null);

  const activeHuruf =
    semuaHurufHijaiyah.find((item) => item.id === selectedId) || semuaHurufHijaiyah[5];

  const stopAllAudio = () => {
    playbackManagerRef.current?.stop();
    setIsPlayingRef(false);
    setPlayingKind(null);
  };

  const clearRecordedAudio = () => {
    if (recordedUrlRef.current) {
      revokeAudioUrl(recordedUrlRef.current);
      recordedUrlRef.current = null;
    }
    setRecordedAudio(null);
  };

  const stopAllMedia = () => {
    recordingSessionIdRef.current += 1;
    assessmentAbortRef.current?.abort();
    assessmentAbortRef.current = null;
    setIsAssessing(false);
    setAssessment(null);
    stopAllAudio();
    if (recordingControllerRef.current) {
      recordingControllerRef.current.cancel();
      recordingControllerRef.current = null;
    }
    setIsListening(false);
    setVoiceLevel(0);
    setIsSoundActive(false);
  };

  useEffect(() => {
    return () => {
      recordingSessionIdRef.current += 1;
      assessmentAbortRef.current?.abort();
      playbackManagerRef.current?.stop();
      if (recordingControllerRef.current) {
        recordingControllerRef.current.cancel();
        recordingControllerRef.current = null;
      }
      if (recordedUrlRef.current) {
        revokeAudioUrl(recordedUrlRef.current);
        recordedUrlRef.current = null;
      }
    };
  }, []);

  const handleSelectHuruf = (id: string) => {
    stopAllMedia();
    clearRecordedAudio();
    setShowResultModal(false);
    setSelectedId(id);
  };

  const handlePlayHurufRef = (kind: 'betul' | 'salah') => {
    if (isListening) {
      return;
    }

    if (isPlayingRef && playingKind === kind) {
      stopAllAudio();
      return;
    }

    if (kind === 'salah') {
      if (!activeHuruf.errorAudioSrc) {
        stopAllAudio();
        alert(`Contoh sebutan salah bagi huruf ${activeHuruf.char} (${activeHuruf.name}) tidak tersedia.`);
        return;
      }

      const targetErrorSrc = activeHuruf.errorAudioSrc;
      setIsPlayingRef(true);
      setPlayingKind('salah');

      playbackManagerRef.current?.play(targetErrorSrc, {
        onEnded: () => {
          setIsPlayingRef(false);
          setPlayingKind(null);
        },
        onError: () => {
          stopAllAudio();
          alert(`Contoh sebutan salah bagi huruf ${activeHuruf.char} (${activeHuruf.name}) tidak tersedia atau gagal dimainkan.`);
        },
      });
      return;
    }

    const targetBetulSrc = activeHuruf.audioSrc;
    setIsPlayingRef(true);
    setPlayingKind('betul');

    playbackManagerRef.current?.play(targetBetulSrc, {
      onEnded: () => {
        setIsPlayingRef(false);
        setPlayingKind(null);
      },
      onError: () => {
        stopAllAudio();
        alert(`Fail audio rujukan (${targetBetulSrc}) tidak dijumpai di folder public/media/rujukan/huruf.`);
      },
    });
  };

  const handlePlayUserRecording = () => {
    if (!recordedAudio || isListening) {
      return;
    }

    if (isPlayingRef && playingKind === 'user') {
      stopAllAudio();
      return;
    }

    setIsPlayingRef(true);
    setPlayingKind('user');

    playbackManagerRef.current?.play(recordedAudio.audioUrl, {
      onEnded: () => {
        setIsPlayingRef(false);
        setPlayingKind(null);
      },
      onError: () => {
        stopAllAudio();
        alert('Rakaman suara anda tidak dapat dimainkan. Sila cuba rakam semula.');
      },
    });
  };

  const handleToggleListen = () => {
    if (isAssessing) return;
    stopAllAudio();

    if (isListening) {
      recordingControllerRef.current?.stop();
      return;
    }

    // Batalkan sebarang pengawal rakaman lama jika masih berbaki dan mulakan ID sesi baharu
    if (recordingControllerRef.current) {
      recordingControllerRef.current.cancel();
      recordingControllerRef.current = null;
    }
    recordingSessionIdRef.current += 1;
    const sessionId = recordingSessionIdRef.current;

    if (!window.confirm("Rakaman suara anda akan dihantar ke perkhidmatan Google Gemini untuk penilaian AI. Teruskan?")) return;
    setRecordSaveError('');
    setAssessment(null);
    clearRecordedAudio();
    setShowResultModal(false);
    setVoiceLevel(0);
    setIsSoundActive(false);
    setIsListening(true);

    const targetHuruf = activeHuruf;

    const controller = startAudioRecording({
      maxDurationMs: 4500,
      soundActivityThreshold: SOUND_ACTIVE_THRESHOLD,
      onLevelChange: (level, active) => {
        if (sessionId !== recordingSessionIdRef.current) return;
        setVoiceLevel(level);
        setIsSoundActive(active);
      },
      onComplete: (result) => {
        if (sessionId !== recordingSessionIdRef.current) {
          revokeAudioUrl(result.audioUrl);
          return;
        }

        recordingControllerRef.current = null;
        recordedUrlRef.current = result.audioUrl;
        setRecordedAudio(result);
        setIsListening(false);
        setVoiceLevel(0);
        setIsSoundActive(false);

        const durationSeconds = (result.durationMs / 1000).toFixed(1);
        const title = `Semak Kendiri: ${targetHuruf.char} (${targetHuruf.name})`;

        const soundStatusText = result.soundActivityStatus === 'detected'
          ? 'Bunyi Dikesan' : result.soundActivityStatus === 'not-detected'
          ? 'Tiada Bunyi Dikesan' : 'Analisis Tiada';
        const base = { title, durationText: `${durationSeconds} saat`, soundStatusText,
          soundActivityStatus: result.soundActivityStatus };
        const abort = new AbortController();
        assessmentAbortRef.current = abort;
        setIsAssessing(true);
        const timeout = window.setTimeout(() => abort.abort(), 90000);
        void (async () => {
          try {
            const ai = await assessAudioWithGemini({
              recording: result, module: 'semak',
              target: `${targetHuruf.char} (${targetHuruf.name})`,
              guidance: `${targetHuruf.makhraj}. ${targetHuruf.guide}`,
              referenceId: targetHuruf.id,
              signal: abort.signal,
            });
            if (sessionId !== recordingSessionIdRef.current) return;
            setAssessment(ai);
            if (
  ai.classification !== 'not-evaluated' &&
  ai.score !== null
) {
  try {
    addRekodEntry(userId, {
      category: 'semak',
      title: `Semak Kendiri: ${targetHuruf.char} (${targetHuruf.name})`,
      score: ai.score,
      status:
        ai.classification === 'accurate'
          ? 'Sebutan Sepadan'
          : 'Sebutan Kurang Sepadan',
      detail: `${ai.feedback} Cadangan: ${ai.suggestion}`,
    });
  } catch (saveError) {
    console.error('Gagal menyimpan rekod Semak Kendiri:', saveError);
    setRecordSaveError('Penilaian selesai, tetapi rekod tidak dapat disimpan.');
  }
}
            setResultData({ ...base,
              status: ai.classification === 'accurate' ? 'Sebutan Sepadan' :
                ai.classification === 'inaccurate' ? 'Sebutan Kurang Sepadan' : 'Tidak Dinilai',
              feedback: ai.feedback,
            });
            setShowResultModal(true);
          } catch (err) {
            if (sessionId !== recordingSessionIdRef.current) return;
            setResultData({ ...base, status: 'Penilaian AI Tidak Berjaya',
              feedback: abort.signal.aborted ? 'Masa menunggu penilaian tamat. Sila cuba lagi.' :
                err instanceof Error ? err.message : 'Sila semak sambungan dan cuba lagi.',
            });
            setShowResultModal(true);
          } finally {
            window.clearTimeout(timeout);
            if (sessionId === recordingSessionIdRef.current) {
              assessmentAbortRef.current = null;
              setIsAssessing(false);
            }
          }
        })();
      },
      onError: (err) => {
        if (sessionId !== recordingSessionIdRef.current) return;

        recordingControllerRef.current = null;
        setIsListening(false);
        setVoiceLevel(0);
        setIsSoundActive(false);

        setResultData({
          title: `Semak Kendiri: ${targetHuruf.char} (${targetHuruf.name})`,
          durationText: '0.0 saat',
          soundStatusText: 'Gagal',
          soundActivityStatus: 'error',
          status:
            err.code === 'PERMISSION_DENIED'
              ? 'Mikrofon Tidak Dibenarkan'
              : 'Rakaman Tidak Berjaya',
          feedback: err.message,
        });
        setShowResultModal(true);
      },
    });

    if (sessionId === recordingSessionIdRef.current) {
      recordingControllerRef.current = controller;
    } else {
      controller.cancel();
    }
  };

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 px-3.5 py-2.5 space-y-2.5 select-none relative pb-4 overflow-hidden font-sans">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={bgImage}
          alt="Latar belakang aplikasi"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#f8f3fc]/88 backdrop-blur-xs" />
      </div>

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/80">
          <button
            type="button"
            onClick={() => {
              stopAllMedia();
              clearRecordedAudio();
              onBack?.();
            }}
            className="p-1 -ml-1 text-slate-800 hover:bg-purple-100/50 rounded-full transition cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center flex-1">
            <span className="text-base font-black text-[#7c3aed] tracking-tight block leading-tight">
              Semak Kendiri
            </span>
            <span className="text-[9px] font-bold text-slate-900 uppercase tracking-wider block">
              Uji Sebutan dan Ketepatan Makhraj Huruf
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAllMedia();
              clearRecordedAudio();
              onNavigateToSettings?.();
            }}
            className="p-1.5 bg-purple-100/90 text-[#7c3aed] hover:bg-purple-200/80 rounded-full transition cursor-pointer"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white/95 border border-purple-200 rounded-2xl p-2 shadow-2xs space-y-1.5">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
            {semuaHurufHijaiyah.map((item) => {
              const active = item.id === activeHuruf.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectHuruf(item.id)}
                  className={`w-9 h-9 rounded-xl font-serif text-base font-bold transition flex-shrink-0 flex items-center justify-center cursor-pointer ${
                    active
                      ? 'bg-[#7c3aed] text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-purple-200 hover:bg-purple-50'
                  }`}
                  title={`${item.char} - ${item.name}`}
                >
                  {item.char}
                </button>
              );
            })}
          </div>
          <div className="w-14 h-1.5 bg-purple-200/90 rounded-full mx-auto" />
        </div>

        <div className="bg-white border border-purple-200 rounded-[26px] p-4 shadow-md space-y-3">
          <div className="text-center space-y-1">
            <div className="text-4xl font-serif font-black text-[#7c3aed] leading-none py-1">
              {activeHuruf.char}
            </div>
            <div className="text-xs font-extrabold text-slate-800">
              {activeHuruf.name}
            </div>
            <div className="text-[11px] font-semibold text-[#7c3aed]">
              {renderItalicTerms(activeHuruf.makhraj)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handlePlayHurufRef('betul')}
              disabled={isListening}
              className="py-2 px-2 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 text-[#7c3aed] font-bold text-[10.5px] rounded-xl border border-purple-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'betul' ? 'animate-bounce text-emerald-600' : ''}`} />
              <span className="truncate">
                {isPlayingRef && playingKind === 'betul' ? 'Henti Rujukan' : 'Audio Rujukan Betul'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePlayHurufRef('salah')}
              disabled={isListening}
              className="py-2 px-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 font-bold text-[10.5px] rounded-xl border border-rose-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'salah' ? 'animate-bounce text-rose-600' : ''}`} />
              <span className="truncate">
                {isPlayingRef && playingKind === 'salah' ? 'Henti Contoh Salah' : 'Contoh Sebutan Salah'}
              </span>
            </button>
          </div>

          <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7c3aed]" />
              <span className="text-[11px] font-extrabold text-slate-800">
                Panduan Ringkas:
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium leading-relaxed pl-3">
              {renderItalicTerms(activeHuruf.guide)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-purple-100 rounded-[26px] p-3.5 shadow-md space-y-2.5">
          <span className="text-xs font-bold text-slate-800 block leading-none">
            Cara Menjalankan Semakan:
          </span>

          <div className="space-y-1.5">
            <div className="flex items-start gap-2 text-[11px] text-slate-700 font-medium leading-snug">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span>Tekan butang mikrofon di bawah dan sebut huruf dengan jelas.</span>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-slate-700 font-medium leading-snug">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
              <span>Pastikan anda berada di tempat yang tenang dan sunyi untuk hasil rakaman terbaik.</span>
            </div>
          </div>

          {isListening && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7c3aed]">
                <span>
                  {isSoundActive
                    ? 'Bunyi Sedang Dirakam!'
                    : 'Menunggu Sebutan Huruf...'}
                </span>
                <span>Paras Bunyi: {voiceLevel}%</span>
              </div>
              <div className="w-full h-1.5 bg-purple-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 rounded-full ${
                    isSoundActive ? 'bg-emerald-500' : 'bg-[#7c3aed]'
                  }`}
                  style={{ width: `${Math.max(voiceLevel, isSoundActive ? 8 : 0)}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleListen}
            disabled={isAssessing}
            className={`w-full py-3 rounded-2xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              isListening
                ? 'bg-[#e87999] text-white'
                : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white active:scale-[0.98]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>{isAssessing ? 'Sedang Menganalisis AI...' : isListening ? 'Sedang Merakam... (Tekan untuk Henti)' : 'Mulakan Semakan Huruf'}</span>
          </button>

          {isAssessing && <p role="status" className="text-center text-xs text-purple-700">Sila tunggu keputusan penilaian AI...</p>}
          {recordedAudio && !isListening && (
            <button
              type="button"
              onClick={handlePlayUserRecording}
              className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-2xl border border-emerald-200 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Volume2 className={`w-4 h-4 flex-shrink-0 ${isPlayingRef && playingKind === 'user' ? 'animate-bounce text-emerald-600' : ''}`} />
              <span>
                {isPlayingRef && playingKind === 'user'
                  ? 'Henti Rakaman Saya'
                  : `Dengar Rakaman Saya (${(recordedAudio.durationMs / 1000).toFixed(1)} saat)`}
              </span>
            </button>
          )}
        </div>
      </div>

      {showResultModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border-2 border-purple-200 rounded-[32px] p-5 w-full max-w-xs max-h-[92vh] overflow-y-auto shadow-2xl space-y-3.5 text-center relative">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setShowResultModal(false);
              }}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 bg-purple-100 text-[#7c3aed] rounded-2xl mx-auto flex items-center justify-center shadow-inner border border-purple-200">
              <Award className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                {resultData.title}
              </span>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-purple-50 border border-purple-200 rounded-2xl py-2 px-2">
                  <span className="text-[10px] font-bold text-purple-700 block">Tempoh Rakaman</span>
                  <span className="text-base font-black text-purple-900">{resultData.durationText}</span>
                </div>
                <div
                  className={`rounded-2xl py-2 px-2 border ${
                    resultData.soundActivityStatus === 'detected'
                      ? 'bg-emerald-50 border-emerald-200'
                      : resultData.soundActivityStatus === 'not-detected'
                      ? 'bg-amber-50 border-amber-200'
                      : resultData.soundActivityStatus === 'unavailable'
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-rose-50 border-rose-200'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold block ${
                      resultData.soundActivityStatus === 'detected'
                        ? 'text-emerald-700'
                        : resultData.soundActivityStatus === 'not-detected'
                        ? 'text-amber-700'
                        : resultData.soundActivityStatus === 'unavailable'
                        ? 'text-slate-600'
                        : 'text-rose-700'
                    }`}
                  >
                    Aktiviti Bunyi
                  </span>
                  <span
                    className={`text-xs font-black ${
                      resultData.soundActivityStatus === 'detected'
                        ? 'text-emerald-800'
                        : resultData.soundActivityStatus === 'not-detected'
                        ? 'text-amber-800'
                        : resultData.soundActivityStatus === 'unavailable'
                        ? 'text-slate-700'
                        : 'text-rose-800'
                    }`}
                  >
                    {resultData.soundStatusText}
                  </span>
                </div>
              </div>
              <span className="inline-block px-3 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 mt-1">
                {resultData.status}
              </span>
            </div>

            {assessment && (
              <div className="bg-purple-50 rounded-2xl p-3 space-y-1">
                <div className="text-xs font-bold text-purple-700">Anggaran Penilaian AI</div>
                <div className="text-3xl font-black text-purple-900">{assessment.score === null ? '—' : `${Math.round(assessment.score)}%`}</div>
              </div>
            )}
            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 text-[11px] text-slate-700 font-medium leading-relaxed text-left">
              {renderItalicTerms(resultData.feedback)}
              {assessment && <div className="mt-2"><strong>Cadangan Penambahbaikan:</strong><p>{renderItalicTerms(assessment.suggestion)}</p><p className="mt-2 text-[10px] text-slate-500">{assessment.disclaimer}</p></div>}
            </div>
            {recordSaveError && (
              <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800">
                {recordSaveError}
              </div>
            )}

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handlePlayUserRecording}
                disabled={!recordedAudio}
                className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-700 font-bold text-[11px] rounded-xl border border-emerald-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'user' ? 'animate-bounce' : ''}`} />
                <span>
                  {isPlayingRef && playingKind === 'user' ? 'Henti Rakaman Saya' : 'Dengar Rakaman Saya'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayHurufRef('betul')}
                className="w-full py-2 px-3 bg-purple-50 hover:bg-purple-100 text-[#7c3aed] font-bold text-[11px] rounded-xl border border-purple-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'betul' ? 'animate-bounce text-emerald-600' : ''}`} />
                <span>
                  {isPlayingRef && playingKind === 'betul' ? 'Henti Rujukan Betul' : 'Dengar Rujukan Betul'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayHurufRef('salah')}
                className="w-full py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] rounded-xl border border-rose-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'salah' ? 'animate-bounce text-rose-600' : ''}`} />
                <span>
                  {isPlayingRef && playingKind === 'salah' ? 'Henti Contoh Salah' : 'Dengar Contoh Sebutan Salah'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setShowResultModal(false);
              }}
              className="w-full py-2.5 bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs rounded-xl shadow-md transition active:scale-95 cursor-pointer"
            >
              Teruskan Semakan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}