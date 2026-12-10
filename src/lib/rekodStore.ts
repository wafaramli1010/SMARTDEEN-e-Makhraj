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

const STORAGE_KEY_PREFIX = 'emakhraj_rekod_history_v2';

function getStorageKey(userId: string): string {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error('Firebase UID diperlukan untuk mengakses rekod.');
  }
  return `${STORAGE_KEY_PREFIX}:${encodeURIComponent(normalizedUserId)}`;
}

function isRekodEntry(value: unknown): value is RekodEntry {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    (item.category === 'keliru' || item.category === 'semak' || item.category === 'fatihah') &&
    typeof item.title === 'string' &&
    typeof item.score === 'number' &&
    Number.isFinite(item.score) &&
    typeof item.status === 'string' &&
    typeof item.detail === 'string' &&
    typeof item.timestamp === 'string'
  );
}

export function getRekodList(userId: string): RekodEntry[] {
  const raw = localStorage.getItem(getStorageKey(userId));
  if (!raw) return [];

  const parsed: unknown = JSON.parse(raw);

  if (!Array.isArray(parsed) || !parsed.every(isRekodEntry)) {
    throw new Error('Format rekod pencapaian tidak sah.');
  }
  return parsed as RekodEntry[];
}

export function addRekodEntry(
  userId: string,
  entry: Omit<RekodEntry, 'id' | 'timestamp'>,
): RekodEntry[] {
  const storageKey = getStorageKey(userId);
  const current = getRekodList(userId);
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
  localStorage.setItem(storageKey, JSON.stringify(updated));
  return updated;
}

export function clearRekodList(userId: string): RekodEntry[] {
  localStorage.removeItem(getStorageKey(userId));
  return [];
}