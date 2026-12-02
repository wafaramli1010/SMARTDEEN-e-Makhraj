import { useState } from 'react';
import { VocalTractDiagram } from '../components/VocalTractDiagram';

// Import latar belakang
import bgImage from '../assets/background.jpeg';

// Import kesemua 5 gambar rajah organ khusus
import rajahAlJauf from '../assets/rajah al-jauf.jpeg';
import rajahAlHalq from '../assets/rajah al-halq.jpeg';
import rajahAlLisan from '../assets/rajah al-lisan.jpeg';
import rajahAsySyafatain from '../assets/rajah as-syafatain.jpeg';
import rajahAlKhaisyum from '../assets/rajah al-khaisyum.jpeg';

// ====================================================================
// 📥 IMPORT KESEMUA FAIL VIDEO DARI FOLDER src/media/
// ====================================================================
import alifVideo from '../media/alif.mp4';
import baVideo from '../media/ba.mp4';
import dalVideo from '../media/dal.mp4';
import dhodVideo from '../media/Dhod.mp4';
import dzalVideo from '../media/dzal.mp4';
import faVideo from '../media/fa.mp4';
import jimVideo from '../media/jim.mp4';
import kafVideo from '../media/kaf.mp4';
import khaVideo from '../media/kha.mp4';
import lamVideo from '../media/lam.mp4';
import mimVideo from '../media/mim.mp4';
import nunVideo from '../media/nun.mp4';
import qafVideo from '../media/qaf.mp4';
import raVideo from '../media/ra.mp4';
import shinVideo from '../media/shin.mp4';
import sinVideo from '../media/sin.mp4';
import sodVideo from '../media/Sod.mp4';
import taVideo from '../media/ta.mp4';
import thaVideo from '../media/tha.mp4';
import thoVideo from '../media/Tho.mp4';
import wauVideo from '../media/wau.mp4';
import yaVideo from '../media/ya.mp4';
import zaiVideo from '../media/zai.mp4';
import zoVideo from '../media/Zo.mp4';

// Import khusus Al-Halq mengikut nama fail sebenar dalam src/media/
import haKecilVideo from '../media/ha besar.mp4';
import ainVideo from "../media/Ain'.mp4";
import haPedasVideo from '../media/ha (pedas).mp4';
import ghainVideo from "../media/g'ain.mp4";

interface MakhrajProps {
  onBack?: () => void;
  onNavigateToSettings?: () => void;
}

interface LetterInfo {
  char: string;
  name: string;
  sound: string;
  detailGuide: string;
  videoUrl?: string;
  audioUrl?: string;
}

interface MakhrajDetail {
  id: string;
  ar: string;
  title: string;
  sub: string;
  desc: string;
  image: string;
  letters: LetterInfo[];
}

const makhrajDataList: Record<string, MakhrajDetail> = {
  'al-jauf': {
    id: 'al-jauf',
    ar: 'الجوف',
    title: 'Al-Jauf',
    sub: 'Rongga Mulut & Kerongkong',
    desc: 'Kawasan rongga terbuka dari kerongkong hingga mulut. Tempat keluarnya 3 huruf mad (panjang).',
    image: rajahAlJauf,
    letters: [
      {
        char: 'ا',
        name: 'Alif',
        sound: 'Rongga Terbuka',
        detailGuide: 'Buka rongga mulut secara semulajadi tanpa menekan lidah atau bibir, lepaskan udara bebas keluar dengan getaran pita suara.',
        videoUrl: alifVideo,
      },
      {
        char: 'و',
        name: 'Wau (Mad)',
        sound: 'Muncung Bibir & Rongga',
        detailGuide: 'Muncungkan kedua-dua belah bibir ke hadapan membentuk bulatan sambil melepaskan suara mad dari rongga mulut.',
        videoUrl: wauVideo,
      },
      {
        char: 'ي',
        name: 'Ya (Mad)',
        sound: 'Tengah Lidah Rendah & Rongga',
        detailGuide: 'Turunkan rahang bawah sedikit dan lepaskan suara mad mengalir lembut melalui rongga mulut.',
        videoUrl: yaVideo,
      },
    ],
  },
  'al-halq': {
    id: 'al-halq',
    ar: 'الحلق',
    title: 'Al-Halq',
    sub: 'Kerongkong / Tekak',
    desc: 'Terbahagi kepada 3 bahagian: Pangkal tekak (ا, هـ), tengah tekak (ع, ح), dan hujung tekak (غ, خ).',
    image: rajahAlHalq,
    letters: [
      {
        char: 'ا',
        name: 'Alif',
        sound: 'Pangkal Kerongkong',
        detailGuide: 'Rapatkan pita suara di pangkal tekak paling dalam (dekat dada) kemudian lepaskan nafas dengan tegas dan padat.',
        videoUrl: alifVideo,
      },
      {
        char: 'هـ',
        name: 'Ha',
        sound: 'Pangkal Kerongkong',
        detailGuide: 'Keluarkan nafas secara bebas dan lembut dari pangkal tekak paling bawah tanpa tekanan suara yang kasar.',
        videoUrl: haKecilVideo,
      },
      {
        char: 'ع',
        name: 'Ain',
        sound: 'Tengah Kerongkong',
        detailGuide: 'Kepitkan sedikit otot kerongkong tengah ke arah dinding belakang tekak untuk menghasilkan suara yang bersih dan kemas.',
        videoUrl: ainVideo,
      },
      {
        char: 'ح',
        name: 'Ha (Pedas)',
        sound: 'Tengah Kerongkong',
        detailGuide: 'Hembuskan nafas yang bersih dan halus dari tengah kerongkong tanpa sebarang bunyi getaran berkahak.',
        videoUrl: haPedasVideo,
      },
      {
        char: 'غ',
        name: 'Ghain',
        sound: 'Hujung Kerongkong',
        detailGuide: 'Sebutan tebal dari kawasan tekak bahagian atas (dekat anak tekak) dengan suara yang basah dan berdengung halus.',
        videoUrl: ghainVideo,
      },
      {
        char: 'خ',
        name: 'Kha',
        sound: 'Hujung Kerongkong',
        detailGuide: 'Getarkan nafas tebal pada kawasan tekak paling atas dekat rongga mulut hingga menghasilkan desiran garau.',
        videoUrl: khaVideo,
      },
    ],
  },
  'al-lisan': {
    id: 'al-lisan',
    ar: 'اللسان',
    title: 'Al-Lisan',
    sub: 'Lidah',
    desc: 'Makhraj terbesar yang mengeluarkan 18 huruf meliputi pangkal, tengah, tepi dan hujung lidah.',
    image: rajahAlLisan,
    letters: [
      { char: 'ق', name: 'Qaf', sound: 'Pangkal Lidah Belakang', detailGuide: 'Angkat pangkal lidah paling belakang menekan kuat ke lelangit lembut (anak tekak) dengan sebutan tebal.', videoUrl: qafVideo },
      { char: 'ك', name: 'Kaf', sound: 'Pangkal Lidah Depan', detailGuide: 'Pangkal lidah sedikit ke depan dari Qaf menekan lelangit keras berserta hembusan angin halus (hamas).', videoUrl: kafVideo },
      { char: 'ج', name: 'Jim', sound: 'Tengah Lidah', detailGuide: 'Tengah lidah ditekan rapat ke lelangit atas sehingga tiada nafas berdesir yang bocor keluar.', videoUrl: jimVideo },
      { char: 'ش', name: 'Syin', sound: 'Tengah Lidah', detailGuide: 'Angkat tengah lidah ke arah lelangit tanpa merapatkannya dan sebarkan hembusan angin luas di dalam mulut (tafassyi).', videoUrl: shinVideo },
      { char: 'ي', name: 'Ya', sound: 'Tengah Lidah', detailGuide: 'Tengah lidah dinaikkan mendekati lelangit atas tanpa menyentuhnya, menghasilkan sebutan konsonan lembut.', videoUrl: yaVideo },
      { char: 'ض', name: 'Dhad', sound: 'Tepi Lidah', detailGuide: 'Rapatkan salah satu atau kedua-dua tepi lidah ke deretan gigi geraham atas sambil memanjangkan suara sedikit.', videoUrl: dhodVideo },
      { char: 'ل', name: 'Lam', sound: 'Hujung Tepi Lidah', detailGuide: 'Hujung bahagian depan lidah menyentuh bahagian gusi gigi kacip atas.', videoUrl: lamVideo },
      { char: 'ن', name: 'Nun', sound: 'Hujung Lidah', detailGuide: 'Hujung lidah menempel pada gusi dua gigi kacip atas berserta dengung (ghunnah) dari rongga hidung.', videoUrl: nunVideo },
      { char: 'ر', name: 'Ra', sound: 'Hujung Lidah (Getar)', detailGuide: 'Hujung lidah dinaikkan menghampiri lelangit depan dengan getaran halus yang terkawal (maksima 2 getaran).', videoUrl: raVideo },
      { char: 'ط', name: 'Tha', sound: 'Hujung Lidah & Gigi Atas', detailGuide: 'Hujung lidah ditekankan pada pangkal gigi kacip atas dengan suara tebal dan lidah melengkung ke lelangit.', videoUrl: thoVideo },
      { char: 'د', name: 'Dal', sound: 'Hujung Lidah & Gigi Atas', detailGuide: 'Hujung lidah ditekankan pada pangkal gigi kacip atas dengan sebutan nipis dan jelas.', videoUrl: dalVideo },
      { char: 'ت', name: 'Ta', sound: 'Hujung Lidah & Gigi Atas', detailGuide: 'Hujung lidah pada pangkal gigi kacip atas disusuli sedikit hembusan angin halus (hamas).', videoUrl: taVideo },
      { char: 'ص', name: 'Shad', sound: 'Hujung Lidah Bersifat Tebal', detailGuide: 'Hujung lidah hampir menyentuh bahagian belakang gigi kacip bawah dengan desiran kuat dan pangkal lidah naik tebal.', videoUrl: sodVideo },
      { char: 'ز', name: 'Zai', sound: 'Hujung Lidah (Desir Lebah)', detailGuide: 'Hujung lidah di belakang gigi kacip bawah mengeluarkan desiran tajam menyerupai dengung lebah.', videoUrl: zaiVideo },
      { char: 'س', name: 'Sin', sound: 'Hujung Lidah (Desir Halus)', detailGuide: 'Hujung lidah di belakang gigi kacip bawah dengan hembusan angin desiran tajam dan nipis.', videoUrl: sinVideo },
      { char: 'ظ', name: 'Zha', sound: 'Celah Gigi Kacip Atas', detailGuide: 'Keluarkan sedikit hujung lidah menyentuh tepi gigi kacip atas dengan sebutan tebal dan nafas tertahan.', videoUrl: zoVideo },
      { char: 'ذ', name: 'Dzal', sound: 'Celah Gigi Kacip Atas', detailGuide: 'Keluarkan sedikit hujung lidah menyentuh tepi gigi kacip atas dengan sebutan nipis dan lembut.', videoUrl: dzalVideo },
      { char: 'ث', name: 'Tsa', sound: 'Celah Gigi Kacip Atas', detailGuide: 'Hujung lidah keluar sedikit di celah gigi kacip dengan hembusan nafas yang jelas.', videoUrl: thaVideo },
    ],
  },
  'asy-syafatain': {
    id: 'asy-syafatain',
    ar: 'الشفتان',
    title: 'Asy-Syafatain',
    sub: 'Dua Bibir Mulut',
    desc: 'Melibatkan sentuhan bibir atas dan bawah atau pertemuan gigi atas dengan bibir bawah.',
    image: rajahAsySyafatain,
    letters: [
      { char: 'ف', name: 'Fa', sound: 'Gigi Atas & Perut Bibir Bawah', detailGuide: 'Tepi gigi kacip depan atas menekan ke bahagian dalam (perut) bibir bawah dengan hembusan nafas.', videoUrl: faVideo },
      {
        char: 'ب',
        name: 'Ba',
        sound: 'Rapatkan Dua Bibir (Kemas)',
        detailGuide: 'Rapatkan bibir atas dan bibir bawah secara kemas kemudian lepaskan sebutan huruf secara jelas.',
        videoUrl: baVideo,
      },
      { char: 'م', name: 'Mim', sound: 'Rapatkan Bibir & Dengung', detailGuide: 'Rapatkan kedua-dua belah bibir secara santai disertai suara dengung (ghunnah) dari rongga hidung.', videoUrl: mimVideo },
      { char: 'و', name: 'Wau', sound: 'Muncungkan Dua Bibir', detailGuide: 'Muncungkan kedua-dua bibir ke hadapan membentuk bulatan kecil tanpa merapatkannya sepenuhnya.', videoUrl: wauVideo },
    ],
  },
  'al-khaisyum': {
    id: 'al-khaisyum',
    ar: 'الخيشوم',
    title: 'Al-Khaisyum',
    sub: 'Pangkal Rongga Hidung',
    desc: 'Saluran rongga hidung yang mengeluarkan sifat dengung (Ghunnah) untuk huruf Nun dan Mim bertasydid/ikhfa.',
    image: rajahAlKhaisyum,
    letters: [
      { char: 'نّ', name: 'Nun Bertasydid', sound: 'Dengung (Ghunnah)', detailGuide: 'Keluarkan getaran dengungan dari pangkal rongga hidung selama 2 harakat dengan menahan sebutan huruf Nun.', videoUrl: nunVideo },
      { char: 'مّ', name: 'Mim Bertasydid', sound: 'Dengung (Ghunnah)', detailGuide: 'Rapatkan dua bibir dan tahan dengungan penuh di dalam rongga hidung selama 2 harakat.', videoUrl: mimVideo },
    ],
  },
};

export default function MakhrajRoute({ onBack, onNavigateToSettings }: MakhrajProps) {
  const [selectedMakhraj, setSelectedMakhraj] = useState<string | null>(null);
  const [selectedLetterDetail, setSelectedLetterDetail] = useState<LetterInfo | null>(null);

  const sections = [
    { id: 'al-jauf', ar: 'الجوف', title: 'Al-Jauf', sub: 'Rongga' },
    { id: 'al-halq', ar: 'الحلق', title: 'Al-Halq', sub: 'Kerongkong' },
    { id: 'al-lisan', ar: 'اللسان', title: 'Al-Lisan', sub: 'Lidah' },
    { id: 'asy-syafatain', ar: 'الشفتان', title: 'Asy-Syafatain', sub: 'Dua Bibir' },
    { id: 'al-khaisyum', ar: 'الخيشوم', title: 'Al-Khaisyum', sub: 'Hidung' },
  ];

  const activeDetail = selectedMakhraj ? makhrajDataList[selectedMakhraj] : null;

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 p-4 space-y-3 select-none relative pb-6 overflow-hidden font-sans">
      
      {/* 🖼️ LATAR BELAKANG (BACKGROUND) */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img 
          src={bgImage} 
          alt="Latar belakang aplikasi" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#f8f3fc]/88 backdrop-blur-xs" />
      </div>

      {/* KANDUNGAN UTAMA */}
      <div className="relative z-10 space-y-3">
        {selectedLetterDetail ? (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-1 border-b border-purple-200/80">
              <button
                type="button"
                onClick={() => setSelectedLetterDetail(null)}
                className="p-1 -ml-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition flex items-center gap-1"
                aria-label="Kembali"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>

              <div className="text-center flex-1 pr-6">
                <span className="text-sm font-black text-[#7c3aed] tracking-tight block leading-tight">
                  Panduan Huruf {selectedLetterDetail.name}
                </span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                  ({activeDetail?.ar}) {activeDetail?.title}
                </span>
              </div>
            </div>

            <div className="bg-white border-2 border-purple-200 rounded-[28px] py-3 px-4 text-center shadow-lg flex flex-col items-center justify-center">
              <div className="text-4xl font-serif font-black text-[#7c3aed] leading-none py-0.5">
                {selectedLetterDetail.char}
              </div>
              <h3 className="text-xs font-bold text-slate-800 mt-1">{selectedLetterDetail.name}</h3>
              <span className="inline-block px-3 py-0.5 mt-1 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-full border border-purple-200">
                {selectedLetterDetail.sound}
              </span>
            </div>

            <div className="bg-white border border-purple-100 rounded-[28px] p-3 shadow-md space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  <span>🎥</span> Video & Formasi Organ Makhraj
                </span>
                <span className="text-[9px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                  Visual Pergerakan
                </span>
              </div>

              <div className="w-full h-52 bg-slate-900 rounded-2xl overflow-hidden relative flex items-center justify-center border border-slate-300 shadow-inner">
                {selectedLetterDetail.videoUrl ? (
                  <video
                    src={selectedLetterDetail.videoUrl}
                    controls
                    autoPlay
                    loop
                    muted
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="relative w-full h-full bg-slate-950 flex items-center justify-center p-1.5">
                    <img
                      src={activeDetail?.image}
                      alt={`Rajah Makhraj ${selectedLetterDetail.name}`}
                      className="h-full w-full object-contain rounded-lg"
                    />
                    <div className="absolute inset-0 bg-purple-950/10 flex items-center justify-center pointer-events-none">
                      <span className="w-10 h-10 rounded-full bg-purple-500/20 border border-purple-400/50 animate-ping" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-purple-100 rounded-[28px] p-3.5 shadow-md space-y-1 text-left">
              <span className="text-xs font-bold text-slate-800 block">Cara Sebutan / Kedudukan Organ:</span>
              <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-2.5 text-[11px] text-slate-700 leading-relaxed">
                {selectedLetterDetail.detailGuide}
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSelectedLetterDetail(null)}
                className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 active:scale-[0.98] text-slate-700 font-bold text-xs rounded-xl transition shadow-sm"
              >
                ← Kembali ke Senarai Huruf {activeDetail?.title}
              </button>
            </div>
          </div>
        ) : activeDetail ? (
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-[#7c3aed] via-[#8b5cf6] to-[#6d28d9] border border-purple-300/30 rounded-[28px] p-4 shadow-xl space-y-2.5 text-center text-white">
              <div>
                <span className="text-3xl font-serif font-black text-purple-100 block leading-tight">
                  {activeDetail.ar}
                </span>
                <h2 className="text-sm font-bold text-white leading-tight mt-0.5">{activeDetail.title}</h2>
                <p className="text-[11px] text-purple-100 font-medium">{activeDetail.sub}</p>
              </div>

              <div className="w-full h-44 bg-white rounded-2xl border border-purple-200/80 flex items-center justify-center overflow-hidden p-2 shadow-inner">
                <img
                  src={activeDetail.image}
                  alt={`Rajah ${activeDetail.title}`}
                  className="h-full w-full object-contain rounded-xl"
                />
              </div>

              <p className="text-[11px] text-slate-800 font-medium leading-relaxed text-left bg-white p-3 rounded-2xl border border-purple-100 shadow-sm">
                {activeDetail.desc}
              </p>
            </div>

            <div className="bg-white border border-purple-100 rounded-[28px] p-3.5 shadow-md space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-700">Senarai Huruf ({activeDetail.letters.length}):</span>
                <span className="text-[9px] text-purple-700 font-bold bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                  Tekan huruf untuk lihat animasi
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-0.5 [&::-webkit-scrollbar]:hidden">
                {activeDetail.letters.map((ltr, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedLetterDetail(ltr)}
                    className="bg-white hover:bg-purple-50/60 border border-purple-100 hover:border-purple-400 rounded-2xl p-2.5 flex items-center justify-between transition shadow-2xs text-left active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-purple-100 text-[#7c3aed] border border-purple-200 font-serif font-bold text-base flex items-center justify-center flex-shrink-0 shadow-inner">
                        {ltr.char}
                      </span>
                      <div>
                        <span className="text-[11px] font-bold text-slate-800 block leading-tight">{ltr.name}</span>
                        <span className="text-[9px] text-slate-500 leading-none">{ltr.sound}</span>
                      </div>
                    </div>
                    <span className="text-xs text-purple-400 font-bold">▶</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedMakhraj(null)}
              className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 active:scale-[0.98] text-slate-700 font-bold text-xs rounded-xl transition shadow-sm"
            >
              ← Kembali ke Pilihan Rajah
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between pb-2 border-b border-purple-200/80">
              <button
                type="button"
                onClick={onBack}
                className="p-1 -ml-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
                aria-label="Kembali"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>

              <div className="text-center flex-1">
                <span className="text-lg font-black text-[#7c3aed] tracking-tight block leading-tight">
                  e-Makhraj
                </span>
                <span className="text-[10px] font-bold text-slate-900 uppercase tracking-wider block">
                  BELAJAR MAKHRAJ HURUF
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigateToSettings && onNavigateToSettings()}
                className="w-9 h-9 rounded-2xl bg-white text-[#7c3aed] border border-purple-200 hover:bg-purple-50 transition flex items-center justify-center shadow-md active:scale-95"
                title="Tetapan Aplikasi"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>

            <p className="text-[11px] text-center text-slate-600 font-medium">
              Sentuh gambarajah organ atau pilih 5 kategori di bawah:
            </p>

            <div className="bg-white border border-purple-200 rounded-[28px] p-3 shadow-lg flex items-center justify-center cursor-pointer">
              <div className="scale-95 origin-center">
                <VocalTractDiagram
                  selected={selectedMakhraj}
                  onSelect={(id) => setSelectedMakhraj(id)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[#7c3aed] font-bold text-xs px-1">
                <span>📖</span>
                <span>5 Bahagian Utama Makhraj (Pilih untuk Masuk)</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {sections.map((sec, idx) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedMakhraj(sec.id)}
                    className={`bg-gradient-to-r from-[#7c3aed] via-[#8b5cf6] to-[#6d28d9] hover:opacity-95 border border-purple-300/40 text-center rounded-[22px] p-3 shadow-md transition active:scale-[0.98] ${
                      idx === 2 ? 'col-span-2 py-3.5' : ''
                    }`}
                  >
                    <div className="text-xl font-bold font-serif text-white drop-shadow-sm leading-none">
                      {sec.ar}
                    </div>
                    <div className="text-xs font-black text-white mt-1 drop-shadow-xs">
                      {sec.title}
                    </div>
                    <div className="text-[10px] text-purple-100 font-medium leading-none mt-0.5">
                      {sec.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}