import { ArrowLeft, Award, BookOpen, CheckCircle } from "lucide-react";
import bgImage from "../assets/background.jpeg";

interface TetapanProps {
  onBack?: () => void;
}

export default function TetapanRoute({ onBack }: TetapanProps) {
  return (
    <div className="min-h-full bg-[#f8f3fc] text-slate-800 p-4 space-y-3 select-none relative pb-6 overflow-hidden font-sans">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={bgImage}
          alt="Latar belakang aplikasi"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#f8f3fc]/88 backdrop-blur-xs" />
      </div>

      <div className="relative z-10 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-purple-200/85">
          <button
            type="button"
            onClick={onBack}
            className="p-1 -ml-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="text-center flex-1">
            <span className="text-lg font-black text-[#7c3aed] tracking-tight block leading-tight">
              Tetapan &amp; Akaun
            </span>
            <span className="text-[10px] font-bold text-slate-900 uppercase tracking-wider block">
              Maklumat dan rujukan aplikasi e-Makhraj
            </span>
          </div>

          <div className="w-9" />
        </div>

        <div className="bg-white border border-purple-100 rounded-[24px] p-4 shadow-md space-y-2">
          <div className="flex items-center gap-2 text-[#7c3aed]">
            <BookOpen className="w-4 h-4" />
            <h3 className="text-xs font-black uppercase tracking-wide">Tentang e-Makhraj</h3>
          </div>
          <p className="text-[10px] text-slate-600 leading-relaxed font-medium">
            e-Makhraj merupakan aplikasi interaktif berasaskan web mudah alih yang dibangunkan khas untuk membantu pembelajaran makhraj huruf Hijaiyah secara tepat, visual, dan kendiri.
          </p>
        </div>

        <div className="bg-white border border-purple-100 rounded-[24px] p-4 shadow-md space-y-3">
          <div className="flex items-center gap-2 text-[#7c3aed]">
            <Award className="w-4 h-4" />
            <h3 className="text-xs font-black uppercase tracking-wide">Kredit &amp; Penghargaan</h3>
          </div>

          <div className="space-y-2.5">
            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 space-y-0.5">
              <span className="text-[9px] font-bold text-purple-600 uppercase tracking-wider block">
                Penyelia Projek (FYP)
              </span>
              <h4 className="text-xs font-black text-slate-800">
                DR HAPINI BIN AWANG
              </h4>
              <span className="text-[10px] text-slate-500 font-medium block">
                Universiti Utara Malaysia (UUM)
              </span>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 space-y-1.5">
              <span className="text-[9px] font-bold text-purple-600 uppercase tracking-wider block">
                Penghargaan Khas &amp; Pakar Rujuk
              </span>
              <ul className="space-y-1 pl-3 list-disc text-[10px] text-slate-700 font-medium">
                <li>Maahad Tahfiz Sains Fatimah Az-Zahrah</li>
                <li>Ustaz Sabri</li>
                <li>Ustaz Zaini</li>
                <li>Ahli Kumpulan / Staf IASDO (IASDO Staff Members)</li>
              </ul>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 space-y-1.5">
              <span className="text-[9px] font-bold text-purple-600 uppercase tracking-wider block">
                Sumber Rujukan &amp; Media
              </span>
              <ul className="space-y-1 pl-3 list-disc text-[10px] text-slate-700 font-medium">
                <li>Rajah Organ Makhraj al-Huruf</li>
                <li>Panduan Tajwid Makhraj &amp; Sifat Huruf Hijaiyah</li>
                <li>Klip Pembelajaran Audio Huruf Hijaiyah</li>
              </ul>
            </div>

            <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-3 space-y-1">
              <span className="text-[9px] font-bold text-purple-600 uppercase tracking-wider block">
                Ciri-Ciri Utama Sistem
              </span>
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>29 Huruf Hijaiyah &amp; Panduan Video</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>Modul Pasangan Keliru &amp; Semak Kendiri</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-700 font-medium">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>Rekod Pencapaian &amp; Sejarah Markah</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center pt-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">
            e-Makhraj v1.0.0 • Hak Cipta Terpelihara 2026
          </span>
        </div>
      </div>
    </div>
  );
}