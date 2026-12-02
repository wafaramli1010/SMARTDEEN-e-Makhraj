export type RekodCategory = 'keliru' | 'semak' | 'fatihah';

export interface RekodEntry {
  id: string;
  category: RekodCategory;
  title: string;
  score: number;
  status: string;
  detail: string;
  timestamp: string;
}

const STORAGE_KEY = 'emakhraj_rekod_history_v1';

const defaultRekod: RekodEntry[] = [
  {
    id: 'init-fatihah-1',
    category: 'fatihah',
    title: 'AYAT 1: BISMILLAH',
    score: 95,
    status: 'Cemerlang (Mumtaz)',
    detail: 'Sebutan lafaz Allah dan mad akhir ayat terkawal.',
    timestamp: 'Rekod Rujukan',
  },
  {
    id: 'init-semak-1',
    category: 'semak',
    title: 'Semak Kendiri Makhraj & Sifat',
    score: 80,
    status: 'Baik (Jayyid)',
    detail: '3/5 huruf makhraj disahkan kendiri.',
    timestamp: 'Rekod Rujukan',
  },
  {
    id: 'init-keliru-1',
    category: 'keliru',
    title: 'Pasangan Keliru: ح vs هـ',
    score: 90,
    status: 'Tepat',
    detail: 'Membezakan ha pedas tengah kerongkong dan ha pangkal kerongkong.',
    timestamp: 'Rekod Rujukan',
  },
];

export function getRekodList(): RekodEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultRekod));
      return defaultRekod;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultRekod;
  } catch {
    return defaultRekod;
  }
}

export function addRekodEntry(entry: Omit<RekodEntry, 'id' | 'timestamp'>): RekodEntry[] {
  const current = getRekodList();
  const nowLabel = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const newItem: RekodEntry = {
    ...entry,
    id: `${entry.category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowLabel,
  };

  const updated = [newItem, ...current].slice(0, 50);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // abaikan ralat storan penuh
  }
  return updated;
}

export function clearRekodList(): RekodEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
  return [];
}