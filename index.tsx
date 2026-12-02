import { useState } from "react";
import { BookOpen, ChartNoAxesColumnIncreasing, Headphones, Settings, Users } from "lucide-react";
import skyImage from "../assets/makhraj-sky.jpg";

interface IndexProps {
  onNavigate: (path: string) => void;
}

const activities = [
  { title: "Belajar Makhraj", subtitle: "5 Organ Utama", icon: BookOpen, view: "makhraj" },
  { title: "Semak Kendiri", subtitle: "Latih Huruf", icon: Headphones, view: "semak" },
  { title: "Pasangan Keliru", subtitle: "Bezakan Sebutan", icon: Users, view: "keliru" },
  { title: "Rekod & Kemajuan", subtitle: "Pencapaian Anda", icon: ChartNoAxesColumnIncreasing, view: "rekod" },
];

export default function IndexRoute({ onNavigate }: IndexProps) {
  const [modal, setModal] = useState<string | null>(null);
  const [sound, setSound] = useState(true);

  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 pb-8 select-none relative overflow-x-hidden font-sans">
      
      {/* 1. HEADER UTAMA DENGAN IMEJ MASJID */}
      <div className="relative text-white px-5 pt-6 pb-24 overflow-hidden shadow-md">
        
        {/* Imej Latar Belakang Masjid & Langit Ungu */}
        <div className="absolute inset-0 z-0">
          <img 
            src={skyImage} 
            alt="Latar belakang masjid dan tanglung" 
            className="w-full h-full object-cover object-bottom"
          />
          {/* Lapisan Penapis Ungu Lembut */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-950/20 via-purple-900/10 to-[#f8f3fc]/95" />
        </div>

        {/* Bahagian Atas: Lencana & Butang Tetapan */}
        <div className="flex items-start justify-between relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#7c3aed]/85 backdrop-blur-md border border-white/20 rounded-full text-white text-[10px] font-bold tracking-wide shadow-sm">
            <span>✨</span>
            <span>Aplikasi Pembelajaran Makhraj</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/tetapan')}
            className="w-10 h-10 rounded-2xl bg-white hover:bg-slate-50 text-purple-700 flex items-center justify-center shadow-md transition-all active:scale-95 flex-shrink-0"
            title="Tetapan Aplikasi"
            aria-label="Tetapan Aplikasi"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {/* Tajuk Utama e-Makhraj */}
        <div className="mt-4 space-y-1 relative z-10">
          <h1 className="text-3xl font-black tracking-tight leading-none text-white drop-shadow-md">
            e-Makhraj
          </h1>
          <p className="text-xs text-purple-100 font-medium drop-shadow-sm pt-1">
            Selamat Belajar &amp; Semak Makhraj Huruf
          </p>
        </div>

        {/* Lengkungan Ombak di Bawah Header */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-10">
          <svg className="relative block w-full h-10 text-[#f8f3fc]" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,0 C150,90 350,120 550,60 C750,0 1000,90 1200,20 L1200,120 L0,120 Z" fill="currentColor"></path>
          </svg>
        </div>
      </div>

      {/* Bahagian Kandungan Utama yang Menindih Header (-mt-14) */}
      <div className="px-4 -mt-14 space-y-3 relative z-20">

        {/* 2. KAD DUA MODUL UTAMA (SEMAK KENDIRI & UJIAN AL-FATIHAH) */}
        <div className="grid grid-cols-2 gap-3">
          {/* Kad Semak Kendiri */}
          <div className="bg-white border border-purple-100 rounded-[28px] p-3.5 shadow-xl hover:shadow-2xl transition-all space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-lg font-bold shadow-inner">
                📖
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-800 leading-snug">Semak Kendiri</h3>
                <p className="text-[9.5px] text-slate-400 font-medium leading-tight mt-0.5">Uji &amp; semak sebutan huruf anda</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/semak')}
              className="w-full py-2 bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white font-bold text-[10.5px] rounded-xl transition active:scale-95 shadow-md tracking-wide flex items-center justify-center gap-1.5"
            >
              <span>Mulakan Semakan</span>
              <span>→</span>
            </button>
          </div>

          {/* Kad Ujian Al-Fatihah */}
          <div className="bg-white border border-purple-100 rounded-[28px] p-3.5 shadow-xl hover:shadow-2xl transition-all space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-500 flex items-center justify-center text-lg font-bold shadow-inner">
                ⭐
              </div>
              <div>
                <h3 className="text-xs font-black text-slate-800 leading-snug">Ujian Al-Fatihah</h3>
                <p className="text-[9.5px] text-slate-400 font-medium leading-tight mt-0.5">Uji kelancaran sebutan surah anda</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/fatihah')}
              className="w-full py-2 bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:opacity-95 text-white font-bold text-[10.5px] rounded-xl transition active:scale-95 shadow-md tracking-wide flex items-center justify-center gap-1.5"
            >
              <span>Mulakan Ujian</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* 3. PILIHAN AKTIVITI (KOTAK DIBESARKAN SEDIKIT LAGI) */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10.5px] font-black text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600"></span>
              Pilihan Aktiviti
            </span>
            <button 
              type="button" 
              onClick={() => onNavigate('/makhraj')}
              className="text-[10.5px] font-bold text-purple-600 hover:underline"
            >
              Lihat Semua →
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {activities.map(({ title, subtitle, icon: Icon, view: target }) => (
              <button
                key={title}
                type="button"
                onClick={() => onNavigate(`/${target}`)}
                className="bg-white border border-purple-50 hover:border-purple-300 rounded-[24px] p-3 shadow-xs hover:shadow-md flex flex-col items-center gap-2 transition-all active:scale-95 group text-center"
              >
                <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 group-hover:scale-105 flex items-center justify-center transition shadow-2xs">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11.5px] font-bold text-slate-800 block">
                    {title}
                  </span>
                  <span className="text-[9px] text-slate-400 font-medium">{subtitle}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      {modal && (
        <div className="modal-overlay fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setModal(null)}>
          <div className="learning-modal bg-white rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl" onClick={event => event.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-800">{modal}</h2>
            {modal === "Tetapan" ? (
              <div className="setting-row flex items-center justify-between">
                <label htmlFor="sound" className="text-sm font-medium">Audio sebutan</label>
                <input id="sound" type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} className="w-4 h-4 accent-purple-600" />
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}