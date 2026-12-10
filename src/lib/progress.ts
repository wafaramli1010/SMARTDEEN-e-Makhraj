import { useMemo, useState } from "react";

export type Attempt = { item: string; result: "betul" | "perlu-latihan"; date: string };
const STORAGE_KEY_PREFIX = "emakraj-progress-v2";

function getStorageKey(userId: string): string {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) {
    throw new Error("Firebase UID diperlukan untuk mengakses kemajuan.");
  }
  return `${STORAGE_KEY_PREFIX}:${encodeURIComponent(normalizedUserId)}`;
}

function isAttempt(value: unknown): value is Attempt {
  if (!value || typeof value !== "object") return false;
  const attempt = value as Record<string, unknown>;
  return (
    typeof attempt.item === "string" &&
    (attempt.result === "betul" || attempt.result === "perlu-latihan") &&
    typeof attempt.date === "string"
  );
}

export function readAttempts(userId: string): Attempt[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(getStorageKey(userId));
  if (!raw) return [];

  const parsed: unknown = JSON.parse(raw);

  if (!Array.isArray(parsed) || !parsed.every(isAttempt)) {
    throw new Error("Format kemajuan pengguna tidak sah.");
  }
  return parsed as Attempt[];
}

export function useAttempts(userId: string) {
  const [storedState, setStoredState] = useState(() => loadAttempts(userId));
  const state = useMemo(
    () => storedState.userId === userId ? storedState : loadAttempts(userId),
    [storedState, userId],
  );

  const add = (a: Omit<Attempt, "date">) => {
    if (typeof window === "undefined") {
      throw new Error("Storan kemajuan tidak tersedia di luar pelayar.");
    }
    const storageKey = getStorageKey(userId);
    const next = [{ ...a, date: new Date().toISOString() }, ...readAttempts(userId)].slice(0, 200);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
    setStoredState({ userId, list: next, error: null });
  };

  const clear = () => {
    if (typeof window === "undefined") {
      throw new Error("Storan kemajuan tidak tersedia di luar pelayar.");
    }
    window.localStorage.removeItem(getStorageKey(userId));
    setStoredState({ userId, list: [], error: null });
  };

  return { list: state.list, add, clear, error: state.error };
}

function loadAttempts(userId: string) {
  try {
    return { userId, list: readAttempts(userId), error: null };
  } catch (error) {
    console.error("Gagal memuat kemajuan pengguna:", error);
    return {
      userId,
      list: [],
      error: "Kemajuan tidak dapat dimuat. Sila muat semula.",
    };
  }
}

export const LETTERS = [
  { h: "ء", name: "Hamzah", makhraj: "Pangkal halkum (paling dalam)", group: "Halqi" },
  { h: "هـ", name: "Ha", makhraj: "Pangkal halkum", group: "Halqi" },
  { h: "ع", name: "'Ain", makhraj: "Tengah halkum", group: "Halqi" },
  { h: "ح", name: "Ha (pedas)", makhraj: "Tengah halkum", group: "Halqi" },
  { h: "غ", name: "Ghain", makhraj: "Hujung halkum (dekat mulut)", group: "Halqi" },
  { h: "خ", name: "Kho", makhraj: "Hujung halkum (dekat mulut)", group: "Halqi" },
  { h: "ق", name: "Qaf", makhraj: "Pangkal lidah dengan lelangit lembut", group: "Lisani" },
  { h: "ك", name: "Kaf", makhraj: "Pangkal lidah, sedikit ke depan dari Qaf", group: "Lisani" },
  { h: "ض", name: "Dhad", makhraj: "Tepi lidah dengan geraham atas", group: "Lisani" },
  { h: "ث", name: "Tsa", makhraj: "Hujung lidah dengan hujung gigi atas", group: "Lisani" },
  { h: "ف", name: "Fa", makhraj: "Bibir bawah dengan hujung gigi atas", group: "Syafawi" },
  { h: "م", name: "Mim", makhraj: "Dua bibir bertemu", group: "Syafawi" },
];

export const PAIRS = [
  { a: "ع", b: "ء", tip: "ع dari tengah halkum, ء dari pangkal halkum." },
  { a: "ح", b: "هـ", tip: "ح lebih tersekat & berdesir, هـ lebih lembut dan ringan." },
  { a: "ق", b: "ك", tip: "ق tebal di pangkal lidah, ك nipis sedikit ke depan." },
  { a: "ث", b: "س", tip: "ث lidah keluar sedikit, س lidah di belakang gigi." },
  { a: "ذ", b: "ز", tip: "ذ hujung lidah di gigi atas, ز berdesing." },
];
