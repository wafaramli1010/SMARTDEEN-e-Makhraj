import { useEffect, useState } from "react";

export type Attempt = { item: string; result: "betul" | "perlu-latihan"; date: string };
const KEY = "emakraj-progress";

export function readAttempts(): Attempt[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function useAttempts() {
  const [list, setList] = useState<Attempt[]>([]);
  useEffect(() => setList(readAttempts()), []);
  const add = (a: Omit<Attempt, "date">) => {
    const next = [{ ...a, date: new Date().toISOString() }, ...readAttempts()].slice(0, 200);
    localStorage.setItem(KEY, JSON.stringify(next));
    setList(next);
  };
  const clear = () => {
    localStorage.removeItem(KEY);
    setList([]);
  };
  return { list, add, clear };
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
