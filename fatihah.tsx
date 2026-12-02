import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Volume2, Mic, ArrowLeft, Settings, CheckCircle2, AlertCircle, Award, X, BookOpen } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';

interface FatihahProps {
  onBack?: () => void;
  onNavigateToSettings?: () => void;
}

type ModeType = 'ayat' | 'keseluruhan';

const VOICE_ACTIVE_THRESHOLD = 15;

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

const fullSurahAudio = '/media/surah al fatihah.mp3';

export default function FatihahRoute({ onBack, onNavigateToSettings }: FatihahProps) {
  const [mode, setMode] = useState<ModeType>('ayat');
  const [activeTab, setActiveTab] = useState<number>(1);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [peakDetected, setPeakDetected] = useState<number>(0);
  const [micDeviceName, setMicDeviceName] = useState<string>('');
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const voicedSamplesRef = useRef<number>(0);
  const totalSamplesRef = useRef<number>(0);
  const peakLevelRef = useRef<number>(0);
  const finishingRef = useRef<boolean>(false);
  const hasActiveSessionRef = useRef<boolean>(false);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [scoreResult, setScoreResult] = useState<{
    label: string;
    score: number;
    status: string;
    feedback: string;
  }>({
    label: '',
    score: 0,
    status: '',
    feedback: '',
  });

  const currentAyat = fatihahAyats.find((a) => a.id === activeTab) || fatihahAyats[0];

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsPlayingAudio(false);
  };

  const cleanupVoiceMonitor = () => {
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

  // Batalkan rakaman secara senyap tanpa memaparkan modal atau menyimpan rekod
  const cancelRecordingSilently = () => {
    hasActiveSessionRef.current = false;
    finishingRef.current = true;

    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.onstop = null;
      if (mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // abaikan jika sudah berhenti
        }
      }
      mediaRecorderRef.current = null;
    }

    cleanupVoiceMonitor();
    setIsRecording(false);
  };

  const evaluateVoiceDetection = (label: string, isFullSurah: boolean) => {
    const total = totalSamplesRef.current;
    const voiced = voicedSamplesRef.current;
    const peak = peakLevelRef.current;
    const activePercent = total > 0 ? Math.round((voiced / total) * 100) : 0;

    if (total === 0 || voiced < 4 || peak < VOICE_ACTIVE_THRESHOLD) {
      return {
        label,
        score: 55,
        status: 'Suara Utama Kurang Jelas',
        feedback: `Suara utama tidak cukup kuat/jelas (puncak ${peak}%, ${activePercent}% bingkai aktif). Pastikan anda bercakap dekat dengan mikrofon dan kurangkan gangguan bunyi sekeliling.`,
      };
    }

    const activeRatio = Math.min(1, voiced / total);
    const minExpectedRatio = isFullSurah ? 0.16 : 0.12;
    const coverageScore = Math.min(1, activeRatio / minExpectedRatio);
    const clarityScore = Math.min(1, peak / 45);

    const rawScore = Math.round((coverageScore * 0.6 + clarityScore * 0.4) * 100);
    const finalScore = Math.min(98, Math.max(65, rawScore));

    if (finalScore >= 90) {
      return {
        label,
        score: finalScore,
        status: 'Cemerlang (Mumtaz)',
        feedback: isFullSurah
          ? `Bacaan keseluruhan surah dikesan dengan jelas (${activePercent}% aktif, puncak ${peak}%). Teruskan menjaga makhraj dan waqaf.`
          : `Bacaan ayat dikesan dengan jelas (${activePercent}% aktif, puncak ${peak}%). Jaga sebutan makhraj serta kadar harakat.`,
      };
    }

    if (finalScore >= 75) {
      return {
        label,
        score: finalScore,
        status: 'Baik (Jayyid)',
        feedback: `Bacaan berjaya dikesan (${activePercent}% aktif, puncak ${peak}%). Kekalkan jarak mikrofon yang sesuai dan baca dengan jelas.`,
      };
    }

    return {
      label,
      score: finalScore,
      status: 'Perlu Latihan',
      feedback: `Suara utama dikesan seketika (${activePercent}% aktif, puncak ${peak}%). Cuba baca dengan lebih jelas dan konsisten.`,
    };
  };

  const finishRecordingSession = (label: string, isFullSurah: boolean) => {
    if (!hasActiveSessionRef.current || finishingRef.current) return;
    finishingRef.current = true;
    hasActiveSessionRef.current = false;

    const result = evaluateVoiceDetection(label, isFullSurah);

    addRekodEntry({
      category: 'fatihah',
      title: result.label,
      score: result.score,
      status: result.status,
      detail: result.feedback,
    });

    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.onstop = null;
      if (mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // abaikan jika sudah berhenti
        }
      }
      mediaRecorderRef.current = null;
    }

    cleanupVoiceMonitor();
    setIsRecording(false);
    setScoreResult(result);
    setShowResultModal(true);
  };

  useEffect(() => {
    setShowResultModal(false);
    return () => {
      stopAudio();
      cancelRecordingSilently();
    };
  }, []);

  const handleModeChange = (nextMode: ModeType) => {
    stopAudio();
    cancelRecordingSilently();
    setShowResultModal(false);
    setMode(nextMode);
    if (nextMode === 'ayat') {
      setActiveTab(1);
    }
  };

  const handleTabChange = (ayatId: number) => {
    stopAudio();
    cancelRecordingSilently();
    setShowResultModal(false);
    setActiveTab(ayatId);
  };

  const handlePlayAudio = () => {
    const src = mode === 'keseluruhan' ? fullSurahAudio : currentAyat.audioExample;

    if (isPlayingAudio) {
      stopAudio();
      return;
    }

    stopAudio();
    const audio = new Audio(src);
    audioRef.current = audio;
    setIsPlayingAudio(true);

    audio.play().catch((e) => {
      console.error('Gagal mainkan audio', e);
      alert(`Fail audio (${src}) tidak dijumpai di direktori public/media.`);
      setIsPlayingAudio(false);
    });

    audio.onended = () => {
      setIsPlayingAudio(false);
      audioRef.current = null;
    };
  };

  const handleStartRecording = () => {
    stopAudio();

    if (isRecording && hasActiveSessionRef.current) {
      const label = mode === 'keseluruhan' ? 'KESELURUHAN SURAH AL-FATIHAH' : currentAyat.title;
      finishRecordingSession(label, mode === 'keseluruhan');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Mikrofon tidak disokong pada persekitaran ini.');
      return;
    }

    const label = mode === 'keseluruhan' ? 'KESELURUHAN SURAH AL-FATIHAH' : currentAyat.title;
    const isFullSurah = mode === 'keseluruhan';
    const recordDuration = isFullSurah ? 7000 : 5000;

    setShowResultModal(false);
    finishingRef.current = false;
    hasActiveSessionRef.current = true;
    voicedSamplesRef.current = 0;
    totalSamplesRef.current = 0;
    peakLevelRef.current = 0;
    setPeakDetected(0);

    navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      .then(async (stream) => {
        if (!hasActiveSessionRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const audioTracks = stream.getAudioTracks();
        const activeLabel = audioTracks[0]?.label || 'Mikrofon Lalai';
        setMicDeviceName(activeLabel);

        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

        if (AudioContextCtor) {
          const audioCtx = new AudioContextCtor();
          audioContextRef.current = audioCtx;

          if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
          }

          const source = audioCtx.createMediaStreamSource(stream);

          const highPass = audioCtx.createBiquadFilter();
          highPass.type = 'highpass';
          highPass.frequency.value = 180;

          const lowPass = audioCtx.createBiquadFilter();
          lowPass.type = 'lowpass';
          lowPass.frequency.value = 3400;

          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 512;
          analyser.smoothingTimeConstant = 0.65;

          source.connect(highPass);
          highPass.connect(lowPass);
          lowPass.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const freqArray = new Uint8Array(analyser.frequencyBinCount);

          const monitorVolume = () => {
            if (!hasActiveSessionRef.current || finishingRef.current) return;

            analyser.getByteTimeDomainData(dataArray);
            analyser.getByteFrequencyData(freqArray);

            let sumSquares = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const norm = (dataArray[i] - 128) / 128;
              sumSquares += norm * norm;
            }
            const rms = Math.sqrt(sumSquares / dataArray.length);
            const timeLevel = Math.min(100, Math.round(rms * 450));

            let freqSum = 0;
            for (let i = 0; i < freqArray.length; i++) {
              freqSum += freqArray[i];
            }
            const freqAvg = freqSum / freqArray.length;
            const freqLevel = Math.min(100, Math.round((freqAvg / 128) * 140));

            const level = Math.max(timeLevel, freqLevel);

            totalSamplesRef.current += 1;
            if (level > VOICE_ACTIVE_THRESHOLD) {
              voicedSamplesRef.current += 1;
            }
            if (level > peakLevelRef.current) {
              peakLevelRef.current = level;
              setPeakDetected(level);
            }

            setVoiceLevel(level);
            rafIdRef.current = window.requestAnimationFrame(monitorVolume);
          };

          monitorVolume();
        }

        if (typeof MediaRecorder !== 'undefined') {
          try {
            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            recorder.onstop = () => {
              finishRecordingSession(label, isFullSurah);
            };
            recorder.start();
          } catch {
            // fallback ke pemantau suara sahaja
          }
        }

        setIsRecording(true);

        timerRef.current = window.setTimeout(() => {
          finishRecordingSession(label, isFullSurah);
        }, recordDuration);
      })
      .catch(() => {
        cancelRecordingSilently();
        setScoreResult({
          label,
          score: 65,
          status: 'Mikrofon Tidak Dibenarkan',
          feedback: 'Sila benarkan akses mikrofon pada browser atau tetapan aplikasi untuk mengesan suara.',
        });
        setShowResultModal(true);
      });
  };

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 px-3.5 py-2.5 space-y-2.5 select-none relative pb-4 overflow-hidden font-sans">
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

        {/* Pemilih Dua Bahagian: Ayat Demi Ayat vs Keseluruhan Surah */}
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
            {/* Tab Pilihan Ayat (Ayat 1 hingga Ayat 7) */}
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

            {/* Kad Paparan Ayat */}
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

              <button
                type="button"
                onClick={handlePlayAudio}
                className="w-full py-2.5 bg-purple-50 hover:bg-purple-100 active:scale-[0.98] text-[#7c3aed] font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 border border-purple-200 shadow-2xs cursor-pointer"
              >
                <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'animate-bounce text-emerald-600' : ''}`} />
                <span>
                  {isPlayingAudio
                    ? `Hentikan Audio Ayat ${currentAyat.id}...`
                    : `Dengar Contoh Bacaan (Ayat ${currentAyat.id})`}
                </span>
              </button>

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
          /* Kad Paparan Keseluruhan Surah Mengikut Susunan Ayat 1 - 7 */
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

            <button
              type="button"
              onClick={handlePlayAudio}
              className="w-full py-2 bg-purple-50 hover:bg-purple-100 active:scale-[0.98] text-[#7c3aed] font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 border border-purple-200 shadow-2xs cursor-pointer"
            >
              <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'animate-bounce text-emerald-600' : ''}`} />
              <span>{isPlayingAudio ? 'Hentikan Audio Surah...' : 'Dengar Audio Keseluruhan Surah'}</span>
            </button>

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

        {/* Arahan & Butang Semak Bacaan */}
        <div className="bg-white border border-purple-100 rounded-[26px] p-3.5 shadow-md space-y-2">
          <span className="text-xs font-bold text-slate-800 block leading-none">Cara Menjalankan Semakan:</span>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-medium leading-snug">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>
                {mode === 'keseluruhan'
                  ? 'Dengar audio keseluruhan surah dahulu untuk semak kelancaran.'
                  : 'Dengar contoh audio dahulu untuk pastikan nada dan tajwid tepat.'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-700 font-medium leading-snug">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
              <span>
                {mode === 'keseluruhan'
                  ? renderItalicTerms('Tekan mikrofon dan baca keseluruhan Surah Al-Fatihah dengan tartil.')
                  : renderItalicTerms('Tekan mikrofon di bawah dan baca ayat mengikut tartil.')}
              </span>
            </div>
          </div>

          {/* Penunjuk Suara Langsung Semasa Merakam */}
          {isRecording && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7c3aed]">
                <span>
                  {voiceLevel > VOICE_ACTIVE_THRESHOLD
                    ? 'Suara Sedang Dikesan!'
                    : 'Menunggu Suara Bacaan...'}
                </span>
                <span>
                  {voiceLevel}% (Puncak: {peakDetected}%)
                </span>
              </div>
              <div className="w-full h-2 bg-purple-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 rounded-full ${
                    voiceLevel > VOICE_ACTIVE_THRESHOLD ? 'bg-emerald-500' : 'bg-[#7c3aed]'
                  }`}
                  style={{ width: `${Math.max(voiceLevel, voiceLevel > VOICE_ACTIVE_THRESHOLD ? 8 : 0)}%` }}
                />
              </div>
              {micDeviceName && (
                <span className="text-[9px] text-slate-500 block truncate">
                  Input: {micDeviceName}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleStartRecording}
            className={`w-full py-3 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-md cursor-pointer ${
              isRecording
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white active:scale-[0.98]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>
              {isRecording
                ? 'Sedang Merakam Suara (Tekan untuk Henti)...'
                : mode === 'keseluruhan'
                ? 'Rakam & Semak Keseluruhan Surah'
                : 'Mulakan Latihan Bacaan'}
            </span>
          </button>
        </div>
      </div>

      {/* ========================================== */}
      {/* 🌟 POP-UP MODAL KEPUTUSAN SEMAKAN (RESULT)  */}
      {/* ========================================== */}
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

            <div className="space-y-1">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                Keputusan Semakan {scoreResult.label}
              </span>
              <h3 className="text-2xl font-black text-slate-800">{scoreResult.score}%</h3>
              <span className="inline-block px-3 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
                {renderItalicTerms(scoreResult.status)}
              </span>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 text-[11px] text-slate-700 font-medium leading-relaxed text-left">
              {renderItalicTerms(scoreResult.feedback)}
            </div>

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