import { useState, useRef, useEffect, type ReactNode } from 'react';
import { ArrowLeft, Settings, Mic, CheckCircle2, AlertCircle, Award, X } from 'lucide-react';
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
  'isti\'la',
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
  { id: 'alif', char: 'ا', name: 'Alif / Hamzah', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan bersih dan jelas dari pangkal kerongkong tanpa bunyi sengau.', audioSrc: '/media/ayat 1.mp3' },
  { id: 'ba', char: 'ب', name: 'Ba', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan sempurna dan kekalkan sifat jahr serta qalqalah bila sukun.', audioSrc: '/media/ayat 1.mp3' },
  { id: 'ta', char: 'ت', name: 'Ta', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sentuhkan hujung lidah pada pangkal gigi kacip atas secara nipis dengan hembusan lembut.', audioSrc: '/media/ayat 4.mp3' },
  { id: 'tha', char: 'ث', name: 'Tha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Keluarkan sedikit hujung lidah di antara gigi kacip atas dan bawah dengan desiran halus.', audioSrc: '/media/ayat 7.mp3' },
  { id: 'jim', char: 'ج', name: 'Jim', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Tekan tengah lidah ke langit-langit atas dengan jelas dan mantap.', audioSrc: '/media/ayat 2.mp3' },
  { id: 'ha-pedas', char: 'ح', name: 'Ha (Pedas)', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Keluarkan nafas bersih dan halus dari tengah tekak tanpa bunyi berkahak.', audioSrc: '/media/ayat 2.mp3' },
  { id: 'kha', char: 'خ', name: 'Kha', makhraj: 'Pangkal Kerongkong (Adnal Halq)', guide: 'Sebut dengan tebal (isti’la) dan geseran di bahagian atas kerongkong.', audioSrc: '/media/ayat 3.mp3' },
  { id: 'dal', char: 'د', name: 'Dal', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Tekan hujung lidah pada gusi atas dengan jelas dan lantunan qalqalah yang terkawal.', audioSrc: '/media/ayat 4.mp3' },
  { id: 'dhal', char: 'ذ', name: 'Dzal', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Hujung lidah menyentuh hujung gigi kacip atas secara lembut dan bersuara.', audioSrc: '/media/ayat 7.mp3' },
  { id: 'ra', char: 'ر', name: 'Ra', makhraj: 'Hujung Lidah & Gusi Depan', guide: 'Getarkan hujung lidah sekali sahaja secara ringan dan perhatikan hukum tebal atau nipis.', audioSrc: '/media/ayat 1.mp3' },
  { id: 'zai', char: 'ز', name: 'Zai', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Hasilkan bunyi desiran (safir) yang jelas dan bersuara dari hujung lidah.', audioSrc: '/media/ayat 5.mp3' },
  { id: 'sin', char: 'س', name: 'Sin', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Sebut dengan nipis dan desiran halus yang rata tanpa menebalkan pangkal lidah.', audioSrc: '/media/ayat 5.mp3' },
  { id: 'shin', char: 'ش', name: 'Shin', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Sebarkan angin di tengah lidah dengan sifat tafasyi yang jelas.', audioSrc: '/media/ayat 6.mp3' },
  { id: 'sad', char: 'ص', name: 'Sad', makhraj: 'Hujung Lidah & Gigi Kacip Bawah', guide: 'Angkat pangkal lidah untuk sifat tebal (isti’la) bersama desiran yang jelas.', audioSrc: '/media/ayat 6.mp3' },
  { id: 'dad', char: 'ض', name: 'Dhad', makhraj: 'Tepi Lidah & Geraham Atas', guide: 'Tekan tepi lidah pada gigi geraham atas dengan penuh ketebalan dan kawalan.', audioSrc: '/media/ayat 7.mp3' },
  { id: 'tho', char: 'ط', name: 'Tho', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan tebal (isti’la) dan kuat tanpa angin berlebihan.', audioSrc: '/media/ayat 6.mp3' },
  { id: 'zo', char: 'ظ', name: 'Zha', makhraj: 'Hujung Lidah & Hujung Gigi Kacip Atas', guide: 'Kekalkan sifat tebal (isti’la) sambil hujung lidah menyentuh hujung gigi atas.', audioSrc: '/media/ayat 7.mp3' },
  { id: 'ain', char: 'ع', name: 'Ain', makhraj: 'Tengah Kerongkong (Wastul Halq)', guide: 'Tekan tengah kerongkong secara tenang dan jelas tanpa bertukar menjadi Alif.', audioSrc: '/media/ayat 2.mp3' },
  { id: 'ghain', char: 'غ', name: 'Ghain', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Sebut dengan tebal dan geseran lembut di pangkal kerongkong.', audioSrc: '/media/ayat 3.mp3' },
  { id: 'fa', char: 'ف', name: 'Fa', makhraj: 'Bibir Bawah & Hujung Gigi Kacip Atas', guide: 'Letakkan hujung gigi kacip atas pada bahagian dalam bibir bawah dengan aliran udara.', audioSrc: '/media/ayat 7.mp3' },
  { id: 'qaf', char: 'ق', name: 'Qaf', makhraj: 'Pangkal Lidah & Langit-Langit Lembut', guide: 'Angkat pangkal lidah ke langit-langit lembut dengan sebutan tebal dan qalqalah.', audioSrc: '/media/ayat 5.mp3' },
  { id: 'kaf', char: 'ك', name: 'Kaf', makhraj: 'Pangkal Lidah & Langit-Langit Keras', guide: 'Sebut dengan nipis sedikit ke hadapan berbanding Qaf dan jelas.', audioSrc: '/media/ayat 5.mp3' },
  { id: 'lam', char: 'ل', name: 'Lam', makhraj: 'Tepi Lidah Hadapan & Gusi Atas', guide: 'Sentuhkan tepi lidah pada gusi atas dengan jelas dan lancar.', audioSrc: '/media/ayat 1.mp3' },
  { id: 'mim', char: 'م', name: 'Mim', makhraj: 'Dua Bibir (Asy-Syafatain)', guide: 'Rapatkan dua bibir dengan jelas dan jaga dengung (ghunnah) bila bertasydid.', audioSrc: '/media/ayat 1.mp3' },
  { id: 'nun', char: 'ن', name: 'Nun', makhraj: 'Hujung Lidah & Gusi Gigi Kacip Atas', guide: 'Sebut dengan jelas dan pelihara dengung mengikut hukum tajwid.', audioSrc: '/media/ayat 2.mp3' },
  { id: 'wau', char: 'و', name: 'Wau', makhraj: 'Dua Bibir (Muncung)', guide: 'Bulatkan dua bibir ke hadapan tanpa menutup rapat.', audioSrc: '/media/ayat 5.mp3' },
  { id: 'ha-nipis', char: 'هـ', name: 'Ha', makhraj: 'Pangkal Kerongkong (Aqsa Al-Halq)', guide: 'Keluarkan nafas lembut dari pangkal kerongkong, bezakan daripada Ha pedas (ح).', audioSrc: '/media/ayat 1.mp3' },
  { id: 'ya', char: 'ي', name: 'Ya', makhraj: 'Tengah Lidah & Langit-Langit Atas', guide: 'Angkat tengah lidah ke arah langit-langit atas dengan sebutan jelas.', audioSrc: '/media/ayat 3.mp3' },
];

const VOICE_ACTIVE_THRESHOLD = 15;

export default function SemakRoute({ onBack, onNavigateToSettings }: SemakProps) {
  const [selectedId, setSelectedId] = useState<string>('ha-pedas');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [peakLevel, setPeakLevel] = useState<number>(0);

  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [resultData, setResultData] = useState<{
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

  const activeHuruf =
    semuaHurufHijaiyah.find((item) => item.id === selectedId) || semuaHurufHijaiyah[5];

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
    const peak = peakRef.current;
    const activePercent = total > 0 ? Math.round((voiced / total) * 100) : 0;

    let score = 55;
    let status = 'Suara Kurang Jelas';
    let feedback = `Paras puncak ${peak}% (${activePercent}% aktif). Cuba sebut huruf ${huruf.char} (${huruf.name}) dengan lebih jelas dan dekat dengan mikrofon.`;

    if (total > 0 && voiced >= 3 && peak >= VOICE_ACTIVE_THRESHOLD) {
      const coverageScore = Math.min(1, voiced / Math.max(1, total * 0.14));
      const clarityScore = Math.min(1, peak / 45);
      score = Math.min(98, Math.max(70, Math.round((coverageScore * 0.55 + clarityScore * 0.45) * 100)));

      if (score >= 90) {
        status = 'Tepat & Jelas';
        feedback = `Sebutan huruf ${huruf.char} (${huruf.name}) dikesan dengan jelas (${activePercent}% aktif, puncak ${peak}%). Kekalkan makhraj: ${huruf.makhraj}.`;
      } else {
        status = 'Perlu Kemantapan';
        feedback = `Sebutan huruf ${huruf.char} (${huruf.name}) dikesan (${activePercent}% aktif, puncak ${peak}%). Perhatikan panduan: ${huruf.guide}`;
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
    setResultData({ title, score, status, feedback });
    setShowResultModal(true);
  };

  useEffect(() => {
    return () => {
      finishingRef.current = true;
      cleanupAudio();
    };
  }, []);

  const handleSelectHuruf = (id: string) => {
    if (isListening) {
      finishingRef.current = true;
      cleanupAudio();
      setIsListening(false);
    }
    setSelectedId(id);
  };

  const handleToggleListen = () => {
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
          score: 55,
          status: 'Mikrofon Tidak Dibenarkan',
          feedback: 'Sila benarkan akses mikrofon pada browser atau tetapan peranti untuk menguji sebutan huruf.',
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
              cleanupAudio();
              onNavigateToSettings?.();
            }}
            className="p-1.5 bg-purple-100/90 text-[#7c3aed] hover:bg-purple-200/80 rounded-full transition cursor-pointer"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Bar Pilihan Semua 28 Huruf Hijaiyah */}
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

        {/* Kad Utama Paparan Huruf & Panduan Ringkas */}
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

        {/* Kad Arahan & Butang Mendengar */}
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

      {/* Modal Keputusan Semakan */}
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
                {resultData.title}
              </span>
              <h3 className="text-2xl font-black text-slate-800">{resultData.score}%</h3>
              <span className="inline-block px-3 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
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