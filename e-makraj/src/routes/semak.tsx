import { useState, useRef, useEffect, type ReactNode } from 'react';
import { ArrowLeft, Settings, Mic, Volume2, CheckCircle2, AlertCircle, Award, X } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { addRekodEntry } from '../lib/rekodStore';

interface SemakProps {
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
  targetProfile: {
    minActiveRatio: number;
    idealEnergy: number;
    lowBandRatio: number;
  };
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
  { id: 'alif', char: 'ا', name: 'Alif / Hamzah', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan bersih dan jelas dari pangkal kerongkong tanpa bunyi sengau.', audioSrc: '/media/rujukan/huruf/betul/alif.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/alif salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 36, lowBandRatio: 0.45 } },
  { id: 'ba', char: 'ب', name: 'Ba', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan sempurna dan kekalkan sifat jahr serta qalqalah bila sukun.', audioSrc: '/media/rujukan/huruf/betul/ba.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ba salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 38, lowBandRatio: 0.5 } },
  { id: 'ta', char: 'ت', name: 'Ta', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sentuhkan hujung lidah pada pangkal gigi kacip atas secara nipis dengan hembusan lembut.', audioSrc: '/media/rujukan/huruf/betul/ta.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ta salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 36, lowBandRatio: 0.42 } },
  { id: 'tha', char: 'ث', name: 'Tha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Keluarkan sedikit hujung lidah di antara gigi kacip atas dan bawah dengan desiran halus.', audioSrc: '/media/rujukan/huruf/betul/tha.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/tsa salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 35, lowBandRatio: 0.36 } },
  { id: 'jim', char: 'ج', name: 'Jim', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Tekan tengah lidah ke langit-langit atas dengan jelas dan mantap.', audioSrc: '/media/rujukan/huruf/betul/jim.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/jim salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 38, lowBandRatio: 0.46 } },
  { id: 'ha-pedas', char: 'ح', name: 'Ha (Pedas)', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Keluarkan nafas bersih dan halus dari tengah tekak tanpa bunyi berkahak.', audioSrc: '/media/rujukan/huruf/betul/ha (pedas).mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ha (pedas) salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 36, lowBandRatio: 0.38 } },
  { id: 'kha', char: 'خ', name: 'Kha', makhraj: 'Pangkal Kerongkong (Adnal Halq)', guide: 'Sebut dengan tebal (isti’la) dan geseran di bahagian atas kerongkong.', audioSrc: '/media/rujukan/huruf/betul/kha.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/kha salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 40, lowBandRatio: 0.48 } },
  { id: 'dal', char: 'د', name: 'Dal', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Tekan hujung lidah pada gusi atas dengan jelas dan lantunan qalqalah yang terkawal.', audioSrc: '/media/rujukan/huruf/betul/dal.mp3', errorAudioSrc: undefined, targetProfile: { minActiveRatio: 0.22, idealEnergy: 38, lowBandRatio: 0.48 } },
  { id: 'dhal', char: 'ذ', name: 'Dzal', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Hujung lidah menyentuh hujung gigi kacip atas secara lembut dan bersuara.', audioSrc: '/media/rujukan/huruf/betul/dzal.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/dzal salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 36, lowBandRatio: 0.45 } },
  { id: 'ra', char: 'ر', name: 'Ra', makhraj: 'Hujung Lidah & Gusi Depan', guide: 'Getarkan hujung lidah sekali sahaja secara ringan dan perhatikan hukum tebal atau nipis.', audioSrc: '/media/rujukan/huruf/betul/ra.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ra salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 38, lowBandRatio: 0.46 } },
  { id: 'zai', char: 'ز', name: 'Zai', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Hasilkan bunyi desiran (safir) yang jelas dan bersuara dari hujung lidah.', audioSrc: '/media/rujukan/huruf/betul/zai.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/zai salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 36, lowBandRatio: 0.35 } },
  { id: 'sin', char: 'س', name: 'Sin', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Sebut dengan nipis dan desiran halus yang rata tanpa menebalkan pangkal lidah.', audioSrc: '/media/rujukan/huruf/betul/sin.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/sin salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 36, lowBandRatio: 0.34 } },
  { id: 'shin', char: 'ش', name: 'Shin', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Sebarkan angin di tengah lidah dengan sifat tafasyi yang jelas.', audioSrc: '/media/rujukan/huruf/betul/shin.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/shin salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 38, lowBandRatio: 0.35 } },
  { id: 'sad', char: 'ص', name: 'Sad', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Angkat pangkal lidah untuk sifat tebal (isti’la) bersama desiran yang jelas.', audioSrc: '/media/rujukan/huruf/betul/Sod.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/sad salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 40, lowBandRatio: 0.46 } },
  { id: 'dad', char: 'ض', name: 'Dhad', makhraj: 'Tepi Lidah & Geraham Atas', guide: 'Tekan tepi lidah pada gigi geraham atas dengan penuh ketebalan dan kawalan.', audioSrc: '/media/rujukan/huruf/betul/Dhod.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/dhad salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 40, lowBandRatio: 0.52 } },
  { id: 'tho', char: 'ط', name: 'Tho', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan tebal (isti’la) dan kuat tanpa angin berlebihan.', audioSrc: '/media/rujukan/huruf/betul/Tho.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/tho salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 40, lowBandRatio: 0.52 } },
  { id: 'zo', char: 'ظ', name: 'Zha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Kekalkan sifat tebal (isti’la) sambil hujung lidah menyentuh hujung gigi atas.', audioSrc: '/media/rujukan/huruf/betul/Zo.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/zo salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 40, lowBandRatio: 0.5 } },
  { id: 'ain', char: 'ع', name: 'Ain', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Tekan tengah kerongkong secara tenang dan jelas tanpa bertukar menjadi Alif.', audioSrc: '/media/rujukan/huruf/betul/Ain.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ain salah .mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 38, lowBandRatio: 0.48 } },
  { id: 'ghain', char: 'غ', name: 'Ghain', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan tebal dan geseran lembut di pangkal kerongkong.', audioSrc: "/media/rujukan/huruf/betul/g'ain.mp3", errorAudioSrc: '/media/rujukan/huruf/salah/ghain salah.mp3', targetProfile: { minActiveRatio: 0.25, idealEnergy: 38, lowBandRatio: 0.52 } },
  { id: 'fa', char: 'ف', name: 'Fa', makhraj: 'Bibir Bawah & Hujung Gigi Kacip Atas', guide: 'Letakkan hujung gigi kacip atas pada bahagian dalam bibir bawah dengan aliran udara.', audioSrc: '/media/rujukan/huruf/betul/fa.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/fa salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 35, lowBandRatio: 0.38 } },
  { id: 'qaf', char: 'ق', name: 'Qaf', makhraj: 'Pangkal Lidah & Langit-Langit Lembut', guide: 'Angkat pangkal lidah ke langit-langit lembut dengan sebutan tebal dan qalqalah.', audioSrc: '/media/rujukan/huruf/betul/qaf.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/qaf salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 40, lowBandRatio: 0.52 } },
  { id: 'kaf', char: 'ك', name: 'Kaf', makhraj: 'Pangkal Lidah & Langit-Langit Keras', guide: 'Sebut dengan nipis sedikit ke hadapan berbanding Qaf dan jelas.', audioSrc: '/media/rujukan/huruf/betul/kaf.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/kaf salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 36, lowBandRatio: 0.44 } },
  { id: 'lam', char: 'ل', name: 'Lam', makhraj: 'Tepi Lidah Hadapan & Gusi Atas', guide: 'Sentuhkan tepi lidah pada gusi atas dengan jelas dan lancar.', audioSrc: '/media/rujukan/huruf/betul/lam.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/lam salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 36, lowBandRatio: 0.46 } },
  { id: 'mim', char: 'م', name: 'Mim', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan jelas dan jaga dengung (ghunnah) bila bertasydid.', audioSrc: '/media/rujukan/huruf/betul/mim.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/mim salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 38, lowBandRatio: 0.54 } },
  { id: 'nun', char: 'ن', name: 'Nun', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan jelas dan pelihara dengung mengikut hukum tajwid.', audioSrc: '/media/rujukan/huruf/betul/nun.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/nun salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 38, lowBandRatio: 0.52 } },
  { id: 'wau', char: 'و', name: 'Wau', makhraj: 'Dua Bibir (Muncung)', guide: 'Bulatkan dua bibir ke hadapan tanpa menutup rapat.', audioSrc: '/media/rujukan/huruf/betul/wau.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/wau salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 36, lowBandRatio: 0.54 } },
  { id: 'ha-nipis', char: 'هـ', name: 'Ha', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Keluarkan nafas lembut dari pangkal kerongkong, bezakan daripada Ha pedas (ح).', audioSrc: '/media/rujukan/huruf/betul/ha besar.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ha (besar) salah.mp3', targetProfile: { minActiveRatio: 0.22, idealEnergy: 34, lowBandRatio: 0.38 } },
  { id: 'ya', char: 'ي', name: 'Ya', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Angkat tengah lidah ke arah langit-langit atas dengan sebutan jelas.', audioSrc: '/media/rujukan/huruf/betul/ya.mp3', errorAudioSrc: '/media/rujukan/huruf/salah/ya salah.mp3', targetProfile: { minActiveRatio: 0.24, idealEnergy: 36, lowBandRatio: 0.46 } },
];

const VOICE_ACTIVE_THRESHOLD = 16;

export default function SemakRoute({ onBack, onNavigateToSettings }: SemakProps) {
  const [selectedId, setSelectedId] = useState<string>('ha-pedas');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [isPlayingRef, setIsPlayingRef] = useState<boolean>(false);
  const [playingKind, setPlayingKind] = useState<'betul' | 'salah' | null>(null);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [resultData, setResultData] = useState<{
    title: string;
    score: number;
    errorPercent: number;
    status: string;
    feedback: string;
  }>({
    title: '',
    score: 0,
    errorPercent: 100,
    status: '',
    feedback: '',
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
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

  const activeHuruf =
    semuaHurufHijaiyah.find((item) => item.id === selectedId) || semuaHurufHijaiyah[5];

  const stopRefAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsPlayingRef(false);
    setPlayingKind(null);
  };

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

  const finishListening = (huruf: HurufItem) => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    const total = totalSamplesRef.current;
    const voiced = voicedSamplesRef.current;
    const avgEnergy = total > 0 ? energySumRef.current / total : 0;
    const totalFreq = lowFreqSumRef.current + highFreqSumRef.current;
    const observedLowRatio = totalFreq > 0 ? lowFreqSumRef.current / totalFreq : 0.45;
    const profile = huruf.targetProfile;

    let score = 0;
    let errorPercent = 100;
    let status = 'Tiada / Kurang Suara Dikesan';
    let feedback = `Ketepatan 0% dan kesalahan 100%. Tiada suara sebutan huruf ${huruf.char} (${huruf.name}) dikesan. Cuba sebut dengan jelas di tempat yang tenang dan sunyi.`;

    if (total === 0 || voiced < 4 || avgEnergy < 8) {
      score = voiced === 0 ? 0 : 8;
      errorPercent = 100 - score;
      status = 'Tiada / Kurang Suara Dikesan';
      feedback = `Ketepatan ${score}% dan kesalahan ${errorPercent}%. Suara terlalu perlahan atau tidak kedengaran. Sila sebut huruf ${huruf.char} (${huruf.name}) dengan jelas dekat mikrofon.`;
    } else {
      const activeRatio = Math.min(1, voiced / total);
      const ratioScore = Math.min(1, activeRatio / profile.minActiveRatio);
      const energyScore = Math.min(1, avgEnergy / profile.idealEnergy);
      const spectralDiff = Math.abs(observedLowRatio - profile.lowBandRatio);
      const spectralScore = Math.max(0, 1 - spectralDiff * 2.2);

      const combined = ratioScore * 0.45 + energyScore * 0.3 + spectralScore * 0.25;
      score = Math.min(98, Math.max(15, Math.round(combined * 100)));
      errorPercent = 100 - score;

      if (score >= 85) {
        status = 'Tepat & Jelas';
        feedback = `Ketepatan ${score}% dan kesalahan ${errorPercent}%. Sebutan huruf ${huruf.char} (${huruf.name}) sepadan dengan profil rujukan. Kekalkan makhraj: ${huruf.makhraj}.`;
      } else if (score >= 65) {
        status = 'Perlu Kemantapan';
        feedback = `Ketepatan ${score}% dan kesalahan ${errorPercent}%. Bandingkan sebutan anda dengan audio rujukan betul dan elakkan corak seperti contoh bacaan salah. Panduan: ${huruf.guide}`;
      } else {
        status = 'Perlu Pembetulan Sebutan';
        feedback = `Ketepatan ${score}% dan kesalahan ${errorPercent}%. Sebutan masih berbeza daripada rujukan huruf ${huruf.char} (${huruf.name}). Cuba dengar audio rujukan dan ulang semula: ${huruf.guide}`;
      }
    }

    const title = `Semak Kendiri: ${huruf.char} (${huruf.name})`;

    addRekodEntry({
      category: 'semak',
      title,
      score,
      status,
      detail: feedback,
    });

    cleanupAudio();
    setIsListening(false);
    setResultData({ title, score, errorPercent, status, feedback });
    setShowResultModal(true);
  };

  useEffect(() => {
    return () => {
      finishingRef.current = true;
      stopRefAudio();
      cleanupAudio();
    };
  }, []);

  const handleSelectHuruf = (id: string) => {
    stopRefAudio();
    if (isListening) {
      finishingRef.current = true;
      cleanupAudio();
      setIsListening(false);
    }
    setSelectedId(id);
  };

  const handlePlayHurufRef = (kind: 'betul' | 'salah') => {
    if (isPlayingRef && playingKind === kind) {
      stopRefAudio();
      return;
    }

    stopRefAudio();
    const targetSrc =
      kind === 'betul'
        ? activeHuruf.audioSrc
        : activeHuruf.errorAudioSrc || activeHuruf.audioSrc;
    const audio = new Audio(targetSrc);
    audioRef.current = audio;
    setIsPlayingRef(true);
    setPlayingKind(kind);

    audio.play().catch(() => {
      if (kind === 'salah' && targetSrc !== activeHuruf.audioSrc) {
        const fallbackAudio = new Audio(activeHuruf.audioSrc);
        audioRef.current = fallbackAudio;
        fallbackAudio.play().catch(() => stopRefAudio());
        fallbackAudio.onended = () => stopRefAudio();
      } else {
        alert(`Fail audio rujukan (${targetSrc}) tidak dijumpai di folder public/media/rujukan/huruf.`);
        stopRefAudio();
      }
    });

    audio.onended = () => stopRefAudio();
  };

  const handleToggleListen = () => {
    stopRefAudio();

    if (isListening) {
      finishListening(activeHuruf);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Mikrofon tidak disokong pada persekitaran ini.');
      return;
    }

    finishingRef.current = false;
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

            let lowSum = 0;
            let highSum = 0;
            const midIndex = Math.floor(freqData.length / 2);
            for (let i = 0; i < freqData.length; i++) {
              if (i < midIndex) {
                lowSum += freqData[i];
              } else {
                highSum += freqData[i];
              }
            }

            const freqLvl = Math.min(100, Math.round(((lowSum + highSum) / freqData.length / 128) * 140));
            const lvl = Math.max(timeLvl, freqLvl);

            totalSamplesRef.current += 1;
            energySumRef.current += lvl;
            if (lvl > VOICE_ACTIVE_THRESHOLD) {
              voicedSamplesRef.current += 1;
              lowFreqSumRef.current += lowSum;
              highFreqSumRef.current += highSum;
            }

            setVoiceLevel(lvl);
            rafIdRef.current = window.requestAnimationFrame(loop);
          };

          loop();
        }

        setIsListening(true);

        timerRef.current = window.setTimeout(() => {
          finishListening(activeHuruf);
        }, 4500);
      })
      .catch(() => {
        cleanupAudio();
        setIsListening(false);
        setResultData({
          title: `Semak Kendiri: ${activeHuruf.char} (${activeHuruf.name})`,
          score: 0,
          errorPercent: 100,
          status: 'Mikrofon Tidak Dibenarkan',
          feedback: 'Ketepatan 0% dan kesalahan 100%. Sila benarkan akses mikrofon pada browser atau tetapan peranti untuk menguji sebutan huruf.',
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
              finishingRef.current = true;
              stopRefAudio();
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
              Semak Kendiri
            </span>
            <span className="text-[9px] font-bold text-slate-900 uppercase tracking-wider block">
              Uji Sebutan dan Ketepatan Makhraj Huruf
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              finishingRef.current = true;
              stopRefAudio();
              cleanupAudio();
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
              className="py-2 px-2 bg-purple-50 hover:bg-purple-100 text-[#7c3aed] font-bold text-[10.5px] rounded-xl border border-purple-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Volume2 className={`w-3.5 h-3.5 flex-shrink-0 ${isPlayingRef && playingKind === 'betul' ? 'animate-bounce text-emerald-600' : ''}`} />
              <span className="truncate">
                {isPlayingRef && playingKind === 'betul' ? 'Henti Rujukan' : 'Audio Rujukan Betul'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePlayHurufRef('salah')}
              className="py-2 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10.5px] rounded-xl border border-rose-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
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
              <span>Pastikan anda berada di tempat yang tenang dan sunyi untuk hasil penilaian terbaik.</span>
            </div>
          </div>

          {isListening && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#7c3aed]">
                <span>
                  {voiceLevel > VOICE_ACTIVE_THRESHOLD
                    ? 'Suara Sedang Dikesan!'
                    : 'Menunggu Sebutan Huruf...'}
                </span>
                <span>Paras Suara: {voiceLevel}%</span>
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
            onClick={handleToggleListen}
            className={`w-full py-3 rounded-2xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              isListening
                ? 'bg-[#e87999] text-white'
                : 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white active:scale-[0.98]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>{isListening ? 'Sedang Mendengar...' : 'Mulakan Semakan Huruf'}</span>
          </button>
        </div>
      </div>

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

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
                {resultData.title}
              </span>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl py-2 px-2">
                  <span className="text-[10px] font-bold text-emerald-700 block">Ketepatan</span>
                  <span className="text-xl font-black text-emerald-800">{resultData.score}%</span>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-2xl py-2 px-2">
                  <span className="text-[10px] font-bold text-rose-700 block">Kesalahan</span>
                  <span className="text-xl font-black text-rose-800">{resultData.errorPercent}%</span>
                </div>
              </div>
              <span className="inline-block px-3 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200 mt-1">
                {resultData.status}
              </span>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 text-[11px] text-slate-700 font-medium leading-relaxed text-left">
              {renderItalicTerms(resultData.feedback)}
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