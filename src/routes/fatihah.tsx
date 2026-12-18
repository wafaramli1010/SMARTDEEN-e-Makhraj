import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Volume2, Mic, ArrowLeft, Settings, CheckCircle2, AlertCircle, Award, X, BookOpen } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';
import {
  startAudioRecording,
  createAudioPlaybackManager,
  revokeAudioUrl,
  type AudioRecordingController,
} from '../lib/audioEngine';

import {
  assessAudioWithGemini,
} from '../lib/geminiAssessment';

interface FatihahProps {
  userId: string;
  onBack?: () => void;
  onNavigateToSettings?: () => void;
}

type ModeType = 'ayat' | 'keseluruhan';

interface AudioRujukanItem {
  correctSrc: string;
  errorSrc: string;
  targetProfile: {
    minActiveRatio: number;
    idealEnergy: number;
    lowBandRatio: number;
  };
}

const VOICE_ACTIVE_THRESHOLD = 16;

const ITALIC_TERMS = [
  'mad lazim kalimi muthaqqal',
  "mad 'arid lissukun",
  'ikhfa\' haqiqi',
  'ikhfa’ haqiqi',
  'syamsiah',
  'tarqiq',
  'makhraj',
  'waqaf',
  'tartil',
  'mumtaz',
  'jayyid',
  "tabi'i",
  'lam',
];

const rujukanAudioFatihah: Record<number, AudioRujukanItem> = {
  1: {
    correctSrc: '/media/ayat 1.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 1 salah .mp3',
    targetProfile: { minActiveRatio: 0.25, idealEnergy: 38, lowBandRatio: 0.45 },
  },
  2: {
    correctSrc: '/media/ayat 2.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 2 salah.mp3',
    targetProfile: { minActiveRatio: 0.28, idealEnergy: 40, lowBandRatio: 0.42 },
  },
  3: {
    correctSrc: '/media/ayat 3.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 3 salah.mp3',
    targetProfile: { minActiveRatio: 0.25, idealEnergy: 38, lowBandRatio: 0.48 },
  },
  4: {
    correctSrc: '/media/ayat 4.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 4 salah.mp3',
    targetProfile: { minActiveRatio: 0.25, idealEnergy: 38, lowBandRatio: 0.44 },
  },
  5: {
    correctSrc: '/media/ayat 5.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 5 salah.mp3',
    targetProfile: { minActiveRatio: 0.28, idealEnergy: 40, lowBandRatio: 0.43 },
  },
  6: {
    correctSrc: '/media/ayat 6.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 6 salah.mp3',
    targetProfile: { minActiveRatio: 0.28, idealEnergy: 42, lowBandRatio: 0.5 },
  },
  7: {
    correctSrc: '/media/ayat 7.mp3',
    errorSrc: '/media/rujukan/ayat/ayat 7 salah.mp3',
    targetProfile: { minActiveRatio: 0.34, idealEnergy: 42, lowBandRatio: 0.48 },
  },
};

const rujukanAudioKeseluruhan: AudioRujukanItem = {
  correctSrc: '/media/surah al fatihah.mp3',
  errorSrc: '/media/rujukan/ayat/surah al fatihah salah.mp3',
  targetProfile: { minActiveRatio: 0.35, idealEnergy: 40, lowBandRatio: 0.46 },
};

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

const fatihahAyats = [
  {
    id: 1,
    title: 'AYAT 1: BISMILLAH',
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    guide: "Sebutan lafaz Allah dengan tarqiq (nipis) pada lam sebelumnya, dan panjang mad 'arid lissukun pada akhir.",
    audioExample: '/media/ayat 1.mp3',
  },
  {
    id: 2,
    title: 'AYAT 2: AL-HAMDU',
    arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    guide: 'Jelaskan sebutan huruf Ha (ح) dari tengah kerongkong dan pastikan ain (ع) dibaca dengan tepat.',
    audioExample: '/media/ayat 2.mp3',
  },
  {
    id: 3,
    title: 'AYAT 3: AR-RAHMANIR RAHIM',
    arabic: 'الرَّحْمَٰنِ الرَّحِيمِ',
    guide: 'Hukum syamsiah pada Ar-Rahman dan Ar-Rahim, masukkan lam kepada ra dengan sabdu yang jelas.',
    audioExample: '/media/ayat 3.mp3',
  },
  {
    id: 4,
    title: 'AYAT 4: MALIKI YAUMIDDIN',
    arabic: 'مَالِكِ يَوْمِ الدِّينِ',
    guide: "Panjangkan mad pada 'Maliki' sebanyak 2 harakat secara tabi'i.",
    audioExample: '/media/ayat 4.mp3',
  },
  {
    id: 5,
    title: 'AYAT 5: IYYAKA NA’BUDU',
    arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    guide: "Sabdukan huruf Ya (ي) pada 'Iyyaka' dan jelaskan sebutan ain pada 'Na’budu'.",
    audioExample: '/media/ayat 5.mp3',
  },
  {
    id: 6,
    title: 'AYAT 6: IHDINAS SIRAT',
    arabic: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
    guide: 'Jelaskan huruf Ha (هـ) di pangkal kerongkong dan sebutan sad (ص) dengan sifat tebal dan desiran.',
    audioExample: '/media/ayat 6.mp3',
  },
  {
    id: 7,
    title: 'AYAT 7: SIRATAL LADZINA',
    arabic: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    guide: "Jaga hukum ikhfa' haqiqi pada 'An’amta' dan bacaan mad lazim kalimi muthaqqal (6 harakat) pada 'Ad-Dallin'.",
    audioExample: '/media/ayat 7.mp3',
  },
];



export default function FatihahRoute({
  userId,
  onBack,
  onNavigateToSettings,
}: FatihahProps) {
  const [mode, setMode] = useState<ModeType>('ayat');
  const [activeTab, setActiveTab] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [isAssessing, setIsAssessing] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const [playingType, setPlayingType] = useState<
    'betul' | 'salah' | 'sendiri' | null
  >(null);

  const [recordingUrl, setRecordingUrl] = useState('');
  const [showResultModal, setShowResultModal] = useState(false);
  const [recordSaveError, setRecordSaveError] = useState('');

  const [scoreResult, setScoreResult] = useState<{
    label: string;
    score: number | null;
    status: string;
    feedback: string;
    suggestion: string;
  }>({
    label: '',
    score: null,
    status: '',
    feedback: '',
    suggestion: '',
  });

  const recorderRef =
    useRef<AudioRecordingController | null>(null);

  const playbackRef =
    useRef(createAudioPlaybackManager());

  const audioUrlRef = useRef('');
  const sessionRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const currentAyat =
    fatihahAyats.find((a) => a.id === activeTab) ||
    fatihahAyats[0];

  const activeRujukan =
    mode === 'keseluruhan'
      ? rujukanAudioKeseluruhan
      : rujukanAudioFatihah[currentAyat.id];

  const stopAudio = () => {
    playbackRef.current.stop();
    setIsPlayingAudio(false);
    setPlayingType(null);
  };

  const cancelRecordingSilently = () => {
    sessionRef.current += 1;

    recorderRef.current?.cancel();
    recorderRef.current = null;

    abortRef.current?.abort();
    abortRef.current = null;

    playbackRef.current.stop();
    revokeAudioUrl(audioUrlRef.current);
    audioUrlRef.current = '';

    setRecordingUrl('');
    setIsRecording(false);
    setIsAssessing(false);
    setVoiceLevel(0);
    setIsPlayingAudio(false);
    setPlayingType(null);
    setShowResultModal(false);
  };

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      recorderRef.current?.cancel();
      abortRef.current?.abort();
      playbackRef.current.stop();
      revokeAudioUrl(audioUrlRef.current);
    };
  }, []);

  const handleModeChange = (nextMode: ModeType) => {
    cancelRecordingSilently();
    setMode(nextMode);

    if (nextMode === 'ayat') {
      setActiveTab(1);
    }
  };

  const handleTabChange = (ayatId: number) => {
    cancelRecordingSilently();
    setActiveTab(ayatId);
  };

  const playReferenceAudio = (
    jenis: 'betul' | 'salah' | 'sendiri'
  ) => {
    if (isRecording || isAssessing) return;

    if (isPlayingAudio && playingType === jenis) {
      stopAudio();
      return;
    }

    const src =
      jenis === 'sendiri'
        ? recordingUrl
        : jenis === 'betul'
          ? activeRujukan.correctSrc
          : activeRujukan.errorSrc;

    if (!src) {
      alert('Audio tidak tersedia.');
      return;
    }

    stopAudio();
    setIsPlayingAudio(true);
    setPlayingType(jenis);

    playbackRef.current.play(src, {
      onEnded: stopAudio,
      onError: () => {
        stopAudio();

        alert(
          jenis === 'salah'
            ? 'Contoh bacaan salah tidak tersedia.'
            : 'Audio gagal dimainkan.'
        );
      },
    });
  };

  const handleStartRecording = () => {
    if (isAssessing) return;

    if (recorderRef.current?.isRecording()) {
      recorderRef.current.stop();
      return;
    }

    if (isRecording) return;

    const consent = window.confirm(
      'Rakaman bacaan anda akan dihantar ke Google Gemini untuk penilaian AI. Teruskan?'
    );

    if (!consent) return;

    setRecordSaveError('');
    cancelRecordingSilently();

    const session = sessionRef.current;
    const isFullSurah = mode === 'keseluruhan';

    const label = isFullSurah
      ? 'KESELURUHAN SURAH AL-FATIHAH'
      : currentAyat.title;

    const target = isFullSurah
      ? fatihahAyats
          .map((ayat) => `${ayat.id}. ${ayat.arabic}`)
          .join('\n')
      : currentAyat.arabic;

    const guidance = isFullSurah
      ? 'Nilai bacaan keseluruhan tujuh ayat. Semak kalimah atau ayat tertinggal, susunan bacaan dan kesalahan sebutan yang jelas. Jangan mereka kesalahan jika audio tidak mencukupi.'
      : 'Nilai bacaan ayat sasaran, termasuk kelengkapan kalimah dan ciri sebutan yang dapat didengar.';

    setIsRecording(true);

    recorderRef.current = startAudioRecording({
      maxDurationMs: isFullSurah ? 120000 : 30000,

      onLevelChange: (level) => {
        if (session !== sessionRef.current) return;
        setVoiceLevel(level);
      },

      onError: (error) => {
        if (session !== sessionRef.current) return;

        recorderRef.current = null;
        setIsRecording(false);
        setVoiceLevel(0);

        setScoreResult({
          label,
          score: null,
          status: 'Tidak Dinilai',
          feedback: error.message,
          suggestion: 'Sila cuba rakam semula.',
        });

        setShowResultModal(true);
      },

      onComplete: async (recording) => {
        if (session !== sessionRef.current) {
          revokeAudioUrl(recording.audioUrl);
          return;
        }

        recorderRef.current = null;

        audioUrlRef.current = recording.audioUrl;
        setRecordingUrl(recording.audioUrl);

        setIsRecording(false);
        setVoiceLevel(0);
        setIsAssessing(true);

        const controller = new AbortController();
        abortRef.current = controller;

        const timeout = window.setTimeout(
          () => controller.abort(),
          120000
        );

        try {
          const ai = await assessAudioWithGemini({
            recording,
            module: 'fatihah',
            target,
            guidance,
            signal: controller.signal,
          });

          if (session !== sessionRef.current) return;

          const status =
            ai.classification === 'not-evaluated'
              ? 'Tidak Dinilai'
              : ai.classification === 'accurate'
                ? 'Bacaan Sepadan'
                : 'Perlu Pembetulan Sebutan';

          setScoreResult({
            label,
            score: ai.score,
            status,
            feedback: ai.feedback,
            suggestion: ai.suggestion,
          });

          if (
            ai.classification !== 'not-evaluated' &&
            ai.score !== null
          ) {
            try {
              addRekodEntry(userId, {
                category: 'fatihah',
                title: label,
                score: ai.score,
                status,
                detail:
                  ai.feedback +
                  ' Cadangan: ' +
                  ai.suggestion,
              });
            } catch (saveError) {
              console.error('Gagal menyimpan rekod Al-Fatihah:', saveError);
              setRecordSaveError('Penilaian selesai, tetapi rekod tidak dapat disimpan.');
            }
          }

          setShowResultModal(true);
        } catch (error) {
          if (session !== sessionRef.current) return;

          setScoreResult({
            label,
            score: null,
            status: 'Tidak Dinilai',
            feedback: controller.signal.aborted
              ? 'Penilaian AI melebihi had masa.'
              : error instanceof Error
                ? error.message
                : 'Penilaian AI gagal diselesaikan.',
            suggestion:
              'Semak sambungan backend dan cuba semula.',
          });

          setShowResultModal(true);
        } finally {
          window.clearTimeout(timeout);

          if (session === sessionRef.current) {
            abortRef.current = null;
            setIsAssessing(false);
          }
        }
      },
    });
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
              stopAudio();
              cancelRecordingSilently();
              onBack?.();
            }}
            className="p-1 -ml-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center flex-1">
            <span className="text-base font-black text-[#7c3aed] tracking-tight block leading-tight">
              Surah Al-Fatihah
            </span>
            <span className="text-[9px] font-bold text-slate-900 uppercase tracking-wider block">
              {mode === 'keseluruhan' ? 'Semakan Keseluruhan Surah' : 'Semakan Bacaan Ayat Demi Ayat'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              stopAudio();
              cancelRecordingSilently();
              onNavigateToSettings?.();
            }}
            className="p-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-white/90 p-1 rounded-2xl border border-purple-200 shadow-2xs">
          <button
            type="button"
            onClick={() => handleModeChange('ayat')}
            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              mode === 'ayat'
                ? 'bg-[#7c3aed] text-white shadow-sm'
                : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            Ayat Demi Ayat
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('keseluruhan')}
            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              mode === 'keseluruhan'
                ? 'bg-[#7c3aed] text-white shadow-sm'
                : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            Keseluruhan Surah
          </button>
        </div>

        {mode === 'ayat' ? (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
              {fatihahAyats.map((ayat) => (
                <button
                  key={ayat.id}
                  type="button"
                  onClick={() => handleTabChange(ayat.id)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex-shrink-0 cursor-pointer ${
                    activeTab === ayat.id
                      ? 'bg-[#7c3aed] text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  Ayat {ayat.id}
                </button>
              ))}
            </div>

            <div className="bg-white border border-purple-200 rounded-[26px] p-3.5 shadow-md space-y-2.5">
              <div className="text-center">
                <span className="inline-block px-3 py-0.5 bg-purple-50 text-[#7c3aed] text-[9px] font-black uppercase tracking-wider rounded-full border border-purple-200 mb-1.5">
                  {currentAyat.title}
                </span>

                <div
                  dir="rtl"
                  className="text-2xl font-serif font-black text-[#7c3aed] py-1.5 leading-relaxed"
                >
                  {currentAyat.arabic}{' '}
                  <span className="inline-flex items-center justify-center w-6 h-6 mr-1 text-xs font-sans font-black text-[#7c3aed] bg-purple-100 rounded-full align-middle">
                    {currentAyat.id}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => playReferenceAudio('betul')}
                  className="py-2 px-2.5 bg-purple-50 hover:bg-purple-100 active:scale-[0.98] text-[#7c3aed] font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-purple-200 shadow-2xs cursor-pointer"
                >
                  <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingAudio && playingType === 'betul' ? 'animate-bounce text-emerald-600' : ''}`} />
                  <span className="truncate">
                    {isPlayingAudio && playingType === 'betul' ? 'Henti Rujukan' : 'Audio Rujukan Betul'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => playReferenceAudio('salah')}
                  className="py-2 px-2.5 bg-rose-50 hover:bg-rose-100 active:scale-[0.98] text-rose-700 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-rose-200 shadow-2xs cursor-pointer"
                >
                  <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingAudio && playingType === 'salah' ? 'animate-bounce text-rose-600' : ''}`} />
                  <span className="truncate">
                    {isPlayingAudio && playingType === 'salah' ? 'Henti Contoh Salah' : 'Contoh Bacaan Salah'}
                  </span>
                </button>
              </div>

              <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-2.5 space-y-1">
                <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wide block">
                  Panduan Tajwid &amp; Sebutan:
                </span>
                <p className="text-[11px] text-slate-700 font-medium leading-snug">
                  {renderItalicTerms(currentAyat.guide)}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white border border-purple-200 rounded-[26px] p-3.5 shadow-md space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-purple-50 text-[#7c3aed] text-[9px] font-black uppercase tracking-wider rounded-full border border-purple-200">
                <BookOpen className="w-3 h-3" />
                SURAH AL-FATIHAH (AYAT 1 – 7)
              </span>
              <span className="text-[10px] font-bold text-slate-500">7 Ayat</span>
            </div>

            <div
              dir="rtl"
              className="bg-purple-50/40 border border-purple-100 rounded-2xl p-3 max-h-40 overflow-y-auto space-y-2 text-right [&::-webkit-scrollbar]:hidden"
            >
              {fatihahAyats.map((ayat) => (
                <p
                  key={ayat.id}
                  className="text-lg font-serif font-bold text-slate-800 leading-relaxed border-b border-purple-100/80 last:border-b-0 pb-1.5 last:pb-0"
                >
                  {ayat.arabic}{' '}
                  <span className="inline-flex items-center justify-center w-6 h-6 mr-1 text-[11px] font-sans font-black text-[#7c3aed] bg-purple-100 rounded-full align-middle">
                    {ayat.id}
                  </span>
                </p>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => playReferenceAudio('betul')}
                className="py-2 px-2.5 bg-purple-50 hover:bg-purple-100 active:scale-[0.98] text-[#7c3aed] font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-purple-200 shadow-2xs cursor-pointer"
              >
                <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingAudio && playingType === 'betul' ? 'animate-bounce text-emerald-600' : ''}`} />
                <span className="truncate">
                  {isPlayingAudio && playingType === 'betul' ? 'Henti Rujukan' : 'Audio Rujukan Betul'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => playReferenceAudio('salah')}
                className="py-2 px-2.5 bg-rose-50 hover:bg-rose-100 active:scale-[0.98] text-rose-700 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 border border-rose-200 shadow-2xs cursor-pointer"
              >
                <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingAudio && playingType === 'salah' ? 'animate-bounce text-rose-600' : ''}`} />
                <span className="truncate">
                  {isPlayingAudio && playingType === 'salah' ? 'Henti Contoh Salah' : 'Contoh Bacaan Salah'}
                </span>
              </button>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-2.5 space-y-0.5">
              <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wide block">
                Fokus Bacaan Keseluruhan Surah:
              </span>
              <p className="text-[11px] text-slate-700 font-medium leading-snug">
                {renderItalicTerms(
                  'Kekalkan tempo seimbang, bezakan huruf tebal dan nipis, serta jaga sebutan ain, ha pedas, dan mad akhir ayat.'
                )}
              </p>
            </div>
          </div>
        )}

        <div className="bg-white border border-purple-100 rounded-[26px] p-3.5 shadow-md space-y-2">
          <span className="text-xs font-bold text-slate-800 block leading-none">Cara Menjalankan Semakan:</span>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-medium leading-snug">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>
                Dengar audio rujukan betul dan contoh bacaan salah untuk membandingkan sebutan.
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-medium leading-snug">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
              <span>
                {mode === 'keseluruhan'
                  ? renderItalicTerms('Tekan mikrofon dan baca keseluruhan Surah Al-Fatihah dengan tartil di tempat yang tenang dan sunyi.')
                  : renderItalicTerms('Tekan mikrofon di bawah dan baca ayat mengikut tartil di tempat yang tenang dan sunyi.')}
              </span>
            </div>
          </div>

          {isRecording && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7c3aed]">
                <span>
                  {voiceLevel > VOICE_ACTIVE_THRESHOLD
                    ? 'Suara Sedang Dikesan!'
                    : 'Menunggu Suara Bacaan...'}
                </span>
                <span>Paras Suara: {voiceLevel}%</span>
              </div>
              <div className="w-full h-2 bg-purple-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 rounded-full ${
                    voiceLevel > VOICE_ACTIVE_THRESHOLD ? 'bg-emerald-500' : 'bg-[#7c3aed]'
                  }`}
                  style={{ width: `${Math.max(voiceLevel, voiceLevel > VOICE_ACTIVE_THRESHOLD ? 8 : 0)}%` }}
                />
              </div>
              <span className="text-[9px] text-slate-500 block">
  Had rakaman: {mode === 'keseluruhan' ? 120 : 30} saat.
  Tekan berhenti apabila selesai membaca.
</span>
            </div>
          )}

         
<button
  type="button"
  onClick={handleStartRecording}
  disabled={isAssessing}
  className={`w-full py-3 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 ${
    isAssessing
      ? 'bg-purple-300 text-white cursor-wait'
      : isRecording
        ? 'bg-rose-500 text-white animate-pulse'
        : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white'
  }`}
>
  <Mic className="w-4 h-4" />
  <span>
    {isAssessing
      ? 'AI Sedang Menilai Bacaan...'
      : isRecording
        ? 'Berhenti Rakaman'
        : mode === 'keseluruhan'
          ? 'Mulakan Latihan Keseluruhan Surah'
          : 'Mulakan Latihan Bacaan'}
  </span>
</button>

        </div>
      </div>

      {showResultModal && (
        <div className="absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border-2 border-purple-200 rounded-[32px] p-5 w-full max-w-xs shadow-2xl space-y-4 text-center relative animate-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setShowResultModal(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 bg-purple-100 text-[#7c3aed] rounded-2xl mx-auto flex items-center justify-center shadow-inner border border-purple-200">
              <Award className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                Keputusan Semakan {scoreResult.label}
              </span>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl py-2 px-2">
                  <span className="text-[10px] font-bold text-emerald-700 block">Anggaran Penilaian AI</span>
<span className="text-xl font-black text-emerald-800">
  {scoreResult.score === null ? '—' : `${scoreResult.score}%`}
</span>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-2xl py-2 px-2">
  <span className="text-[10px] font-bold text-purple-700 block">Kaedah Penilaian</span>
  <span className="text-sm font-black text-purple-800">Gemini AI</span>
</div>
              </div>
              <span className="inline-block px-3 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 mt-1">
               
  {renderItalicTerms(scoreResult.status)}
</span>
</div>

<div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 text-[11px] text-slate-700">
  {renderItalicTerms(scoreResult.feedback)}

  <p className="mt-2">
    <strong>Cadangan:</strong> {scoreResult.suggestion}
  </p>
</div>
{recordSaveError && (
  <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-800">
    {recordSaveError}
  </div>
)}

{recordingUrl && (
  <button
    type="button"
    onClick={() => playReferenceAudio('sendiri')}
    className="w-full py-2.5 bg-purple-50 border border-purple-200 text-purple-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2"
  >
    <Volume2 className="w-4 h-4" />
    {playingType === 'sendiri'
      ? 'Henti Rakaman Saya'
      : 'Dengar Rakaman Saya'}
  </button>
)}

<p className="text-[10px] text-slate-500">
  Penilaian ini merupakan anggaran AI berdasarkan rakaman suara. Ketepatan makhraj belum disahkan melalui kajian validasi dan tidak menggantikan bimbingan guru tajwid.
</p>

            <button
              type="button"
              onClick={() => setShowResultModal(false)}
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