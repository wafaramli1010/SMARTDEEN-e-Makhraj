import { useMemo, useState } from 'react';
import { ArrowLeft, Settings, Award, Trash2, BookOpen, CheckSquare, GitCompare } from 'lucide-react';
import bgImage from '../assets/background.jpeg';
import { getRekodList, clearRekodList } from '../lib/rekodStore';
import type { RekodEntry, RekodCategory } from '../lib/rekodStore';

interface RekodProps {
  userId: string;
  onBack?: () => void;
  onNavigateToSettings?: () => void;
  onNavigate?: (path: string) => void;
}

type FilterType = 'semua' | RekodCategory;

const categoryMeta: Record<
  RekodCategory,
  { label: string; badgeClass: string; route: string }
> = {
  fatihah: {
    label: 'Al-Fatihah',
    badgeClass: 'bg-purple-100 text-[#7c3aed] border-purple-200',
    route: '/fatihah',
  },
  semak: {
    label: 'Semak Kendiri',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    route: '/semak',
  },
  keliru: {
    label: 'Pasangan Keliru',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    route: '/keliru',
  },
};

const getScoreColorClass = (score: number) =>
  score <= 50 ? 'text-rose-600' : 'text-emerald-600';

const getStatusColorClass = (status: string) => {
  const matchedStatus = status.trim().toLowerCase();

  if (
    [
      'sebutan sepadan',
      'sebutan tepat',
      'kedua-dua sebutan tepat',
      'bacaan sepadan',
    ].includes(matchedStatus)
  ) {
    return 'text-emerald-700 bg-emerald-50 border-emerald-200';
  }

  if (
    [
      'sebutan kurang sepadan',
      'sebutan kurang tepat',
      'perlu latihan lanjut',
      'perlu pembetulan sebutan',
    ].includes(matchedStatus)
  ) {
    return 'text-amber-800 bg-amber-50 border-amber-200';
  }

  return 'text-slate-600 bg-slate-50 border-slate-200';
};

export default function RekodRoute({ userId, onBack, onNavigateToSettings, onNavigate }: RekodProps) {
  const [storedState, setStoredState] = useState(() => loadRecords(userId));
  const state = useMemo(
    () => storedState.userId === userId ? storedState : loadRecords(userId),
    [storedState, userId],
  );
  const records = state.records;
  const [filter, setFilter] = useState<FilterType>('semua');
  const storageError = state.error;

  const handleClear = () => {
    try {
      setStoredState({ userId, records: clearRekodList(userId), error: '' });
    } catch (error) {
      console.error('Gagal memadam rekod pencapaian pengguna:', error);
      setStoredState({
        ...state,
        error: 'Rekod tidak dapat dipadam. Sila cuba lagi.',
      });
    }
  };

  const filteredRecords =
    filter === 'semua' ? records : records.filter((item) => item.category === filter);

  const countByCategory = (cat: RekodCategory) =>
    records.filter((item) => item.category === cat).length;

  const avgScore =
    records.length > 0
      ? Math.round(records.reduce((acc, item) => acc + item.score, 0) / records.length)
      : 0;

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
            onClick={() => onBack?.()}
            className="p-1 -ml-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="text-center flex-1">
            <span className="text-base font-black text-[#7c3aed] tracking-tight block leading-tight">
              Rekod Pencapaian
            </span>
            <span className="text-[9px] font-bold text-slate-900 uppercase tracking-wider block">
              Pasangan Keliru • Semak Kendiri • Al-Fatihah
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToSettings?.()}
            className="p-1 text-[#7c3aed] hover:bg-purple-100/50 rounded-full transition"
            aria-label="Tetapan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {storageError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] text-rose-700">
            {storageError}
          </div>
        )}

        {/* Ringkasan 3 Bahagian */}
        <div className="bg-white border border-purple-200 rounded-[24px] p-3 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#7c3aed]" />
              <span className="text-xs font-extrabold text-slate-800">
                Purata Keseluruhan:{' '}
                <span className={getScoreColorClass(avgScore)}>{avgScore}%</span>
              </span>
            </div>
            {records.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-2">
              <span className="text-[9px] font-bold text-purple-700 block">Al-Fatihah</span>
              <span className="text-sm font-black text-slate-800">{countByCategory('fatihah')}</span>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-2">
              <span className="text-[9px] font-bold text-emerald-700 block">Semak Kendiri</span>
              <span className="text-sm font-black text-slate-800">{countByCategory('semak')}</span>
            </div>
            <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-2">
              <span className="text-[9px] font-bold text-amber-800 block">Pasangan Keliru</span>
              <span className="text-sm font-black text-slate-800">{countByCategory('keliru')}</span>
            </div>
          </div>
        </div>

        {/* Penapis Kategori */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden">
          {(
            [
              { key: 'semua', label: 'Semua' },
              { key: 'keliru', label: 'Pasangan Keliru' },
              { key: 'semak', label: 'Semak Kendiri' },
              { key: 'fatihah', label: 'Al-Fatihah' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition flex-shrink-0 cursor-pointer ${
                filter === tab.key
                  ? 'bg-[#7c3aed] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-purple-200 hover:bg-purple-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Senarai Hasil */}
        <div className="bg-white border border-purple-200 rounded-[26px] p-3.5 shadow-md space-y-2">
          <span className="text-xs font-bold text-slate-800 block">
            Senarai Hasil ({filteredRecords.length})
          </span>

          {filteredRecords.length === 0 ? (
            <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-4 text-center space-y-2">
              <p className="text-[11px] text-slate-600 font-medium">
                Belum ada rekod untuk bahagian ini. Jalankan latihan pada modul berkaitan untuk melihat keputusan di sini.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate?.('/keliru')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-900 rounded-xl text-[10px] font-bold cursor-pointer"
                >
                  <GitCompare className="w-3 h-3" />
                  <span>Pasangan Keliru</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/semak')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-xl text-[10px] font-bold cursor-pointer"
                >
                  <CheckSquare className="w-3 h-3" />
                  <span>Semak Kendiri</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/fatihah')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-100 text-[#7c3aed] rounded-xl text-[10px] font-bold cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Al-Fatihah</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5 [&::-webkit-scrollbar]:hidden">
              {filteredRecords.map((item) => {
                const meta = categoryMeta[item.category];
                return (
                  <div
                    key={item.id}
                    className="bg-purple-50/40 border border-purple-100 rounded-2xl p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block px-2 py-0.5 text-[9px] font-extrabold rounded-full border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {item.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800 leading-snug">
                        {item.title}
                      </span>
                      <span className={`text-sm font-black flex-shrink-0 ${getScoreColorClass(item.score)}`}>
                        {item.score}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <p className="text-[10px] text-slate-600 font-medium leading-snug">
                        {item.detail}
                      </p>
                      <span className={`text-[9px] font-bold border px-2 py-0.5 rounded-full flex-shrink-0 ${getStatusColorClass(item.status)}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function loadRecords(userId: string) {
  try {
    return { userId, records: getRekodList(userId), error: '' };
  } catch (error) {
    console.error('Gagal memuat rekod pencapaian pengguna:', error);
    return {
      userId,
      records: [] as RekodEntry[],
      error: 'Rekod tidak dapat dimuat. Sila muat semula halaman.',
    };
  }
}