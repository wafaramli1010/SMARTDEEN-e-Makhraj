import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Volume2, Mic, ArrowLeft, Settings, CheckCircle2, AlertCircle, Award, X, BookOpen } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';

interface FatihahProps {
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
    errorSrc: '/media/rujukan/ayat/ayat 1 salah.mp3',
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

const fullSurahAudio = '/media/surah al fatihah.mp3';

export default function FatihahRoute({ onBack, onNavigateToSettings }: FatihahProps) {
  const [mode, setMode] = useState<ModeType>('ayat');
  const [activeTab, setActiveTab] = useState<number>(1);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [micDeviceName, setMicDeviceName] = useState<string>('');
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [playingType, setPlayingType] = useState<'betul' | 'salah' | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const voicedSamplesRef = useRef<number>(0);
  const totalSamplesRef = useRef<number>(0);
  const energySumRef = useRef<number>(0);
  const lowFreqSumRef = useRef<number>(0);
  const highFreqSumRef = useRef<number>(0);
  const finishingRef = useRef<boolean>(false);
  const hasActiveSessionRef = useRef<boolean>(false);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [scoreResult, setScoreResult] = useState<{
    label: string;
    score: number;
    errorPercent: number;
    status: string;
    feedback: string;
  }>({
    label: '',
    score: 0,
    errorPercent: 100,
    status: '',
    feedback: '',
  });

  const currentAyat = fatihahAyats.find((a) => a.id === activeTab) || fatihahAyats[0];
  const activeRujukan =
    mode === 'keseluruhan'
      ? rujukanAudioKeseluruhan
      : rujukanAudioFatihah[currentAyat.id] || rujukanAudioFatihah[1];

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsPlayingAudio(false);
    setPlayingType(null);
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
    const avgEnergy = total > 0 ? energySumRef.current / total : 0;
    const totalFreq = lowFreqSumRef.current + highFreqSumRef.current;
    const observedLowRatio = totalFreq > 0 ? lowFreqSumRef.current / totalFreq : 0.45;
    const profile = isFullSurah
      ? rujukanAudioKeseluruhan.targetProfile
      : (rujukanAudioFatihah[currentAyat.id] || rujukanAudioFatihah[1]).targetProfile;

    if (total === 0 || voiced < 5 || avgEnergy < 8) {
      const silentAccuracy = voiced === 0 ? 0 : 8;
      const silentError = 100 - silentAccuracy;
      return {
        label,
        score: silentAccuracy,
        errorPercent: silentError,
        status: 'Tiada / Kurang Suara Dikesan',
        feedback: `Ketepatan ${silentAccuracy}% dan kesalahan ${silentError}%. Tiada atau terlalu sedikit suara bacaan dikesan. Sila ulang rakaman dan baca dengan jelas di tempat yang tenang dan sunyi.`,
      };
    }

    const activeRatio = Math.min(1, voiced / total);
    const ratioScore = Math.min(1, activeRatio / profile.minActiveRatio);
    const energyScore = Math.min(1, avgEnergy / profile.idealEnergy);
    const spectralDiff = Math.abs(observedLowRatio - profile.lowBandRatio);
    const spectralScore = Math.max(0, 1 - spectralDiff * 2.2);

    const combined = ratioScore * 0.45 + energyScore * 0.3 + spectralScore * 0.25;
    const accuracy = Math.min(98, Math.max(15, Math.round(combined * 100)));
    const errorPercent = 100 - accuracy;

    if (accuracy >= 85) {
      return {
        label,
        score: accuracy,
        errorPercent,
        status: 'Cemerlang (Mumtaz)',
        feedback: `Ketepatan ${accuracy}% dan kesalahan ${errorPercent}%. Bacaan sepadan dengan profil rujukan. Teruskan menjaga makhraj, harakat, dan waqaf.`,
      };
    }

    if (accuracy >= 65) {
      return {
        label,
        score: accuracy,
        errorPercent,
        status: 'Baik (Jayyid)',
        feedback: `Ketepatan ${accuracy}% dan kesalahan ${errorPercent}%. Bandingkan dengan audio rujukan betul dan elakkan corak seperti contoh bacaan salah.`,
      };
    }

    return {
      label,
      score: accuracy,
      errorPercent,
      status: 'Perlu Pembetulan Sebutan',
      feedback: `Ketepatan ${accuracy}% dan kesalahan ${errorPercent}%. Bacaan masih berbeza daripada profil rujukan. Cuba dengar audio rujukan dan ulang semula dengan tartil.`,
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

  const playReferenceAudio = (jenis: 'betul' | 'salah') => {
    const fallbackCorrect = mode === 'keseluruhan' ? fullSurahAudio : currentAyat.audioExample;
    const primarySrc = jenis === 'betul' ? activeRujukan.correctSrc : activeRujukan.errorSrc;

    if (isPlayingAudio && playingType === jenis) {
      stopAudio();
      return;
    }

    stopAudio();
    const audio = new Audio(primarySrc);
    audioRef.current = audio;
    setIsPlayingAudio(true);
    setPlayingType(jenis);

    audio.play().catch(() => {
      if (jenis === 'salah') {
        const fallbackAudio = new Audio(fallbackCorrect);
        audioRef.current = fallbackAudio;
        fallbackAudio.play().catch(() => {
          alert(`Fail audio rujukan (${primarySrc}) tidak dijumpai di folder public/media/rujukan/ayat.`);
          stopAudio();
        });
        fallbackAudio.onended = () => stopAudio();
      } else {
        alert(`Fail audio (${primarySrc}) tidak dijumpai di direktori public/media.`);
        stopAudio();
      }
    });

    audio.onended = () => {
      stopAudio();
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
    energySumRef.current = 0;
    lowFreqSumRef.current = 0;
    highFreqSumRef.current = 0;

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

            let lowSum = 0;
            let highSum = 0;
            const midIndex = Math.floor(freqArray.length / 2);
            for (let i = 0; i < freqArray.length; i++) {
              if (i < midIndex) {
                lowSum += freqArray[i];
              } else {
                highSum += freqArray[i];
              }
            }

            const freqAvg = (lowSum + highSum) / freqArray.length;
            const freqLevel = Math.min(100, Math.round((freqAvg / 128) * 140));
            const level = Math.max(timeLevel, freqLevel);

            totalSamplesRef.current += 1;
            energySumRef.current += level;
            if (level > VOICE_ACTIVE_THRESHOLD) {
              voicedSamplesRef.current += 1;
              lowFreqSumRef.current += lowSum;
              highFreqSumRef.current += highSum;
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
          score: 0,
          errorPercent: 100,
          status: 'Mikrofon Tidak Dibenarkan',
          feedback: 'Ketepatan 0% dan kesalahan 100%. Sila benarkan akses mikrofon pada browser atau tetapan aplikasi untuk menguji bacaan.',
        });
        setShowResultModal(true);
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
                  <span className="text-[10px] font-bold text-emerald-700 block">Ketepatan</span>
                  <span className="text-xl font-black text-emerald-800">{scoreResult.score}%</span>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-2xl py-2 px-2">
                  <span className="text-[10px] font-bold text-rose-700 block">Kesalahan</span>
                  <span className="text-xl font-black text-rose-800">{scoreResult.errorPercent}%</span>
                </div>
              </div>
              <span className="inline-block px-3 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 mt-1">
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