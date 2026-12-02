export type MakhrajCategory = {
  id: string;
  name: string;
  arabic: string;
  malay: string;
  diagramLabels: string[];
  letters: { h: string; name: string; tip: string }[];
};

export const MAKHRAJ_CATEGORIES: MakhrajCategory[] = [
  {
    id: "halq",
    name: "Al-Halq",
    arabic: "الحلق",
    malay: "Kerongkong",
    diagramLabels: ["Pangkal", "Tengah", "Hujung"],
    letters: [
      { h: "ء", name: "Hamzah", tip: "Keluarkan suara dari pangkal kerongkong (bahagian paling dalam). Suara terhenti dengan jelas." },
      { h: "هـ", name: "Ha", tip: "Hembuskan udara lembut dari pangkal kerongkong, tanpa sekat." },
      { h: "ع", name: "'Ain", tip: "Keluar dari tengah kerongkong. Buka pangkal tekak dan alirkan suara dengan jelas." },
      { h: "ح", name: "Ha (pedas)", tip: "Keluar dari tengah kerongkong dengan desiran udara yang halus dan tersekat sedikit." },
      { h: "غ", name: "Ghain", tip: "Keluar dari hujung kerongkong (dekat mulut) dengan getaran lembut." },
      { h: "خ", name: "Kho", tip: "Keluar dari hujung kerongkong dengan desiran udara yang kuat." },
    ],
  },
  {
    id: "lisan",
    name: "Al-Lisan",
    arabic: "اللسان",
    malay: "Lidah",
    diagramLabels: ["Pangkal", "Tengah", "Tepi", "Hujung"],
    letters: [
      { h: "ق", name: "Qaf", tip: "Angkat pangkal lidah menyentuh lelangit lembut. Suara tebal dan kuat." },
      { h: "ك", name: "Kaf", tip: "Pangkal lidah, sedikit ke depan dari Qaf. Suara lebih nipis." },
      { h: "ج", name: "Jim", tip: "Tengah lidah menyentuh lelangit atas, lepaskan dengan lembut." },
      { h: "ش", name: "Syin", tip: "Tengah lidah hampir lelangit, biarkan udara mengalir berdesir." },
      { h: "ي", name: "Ya", tip: "Angkat bahagian tengah lidah menghampiri lelangit atas (tetapi jangan sampai menyentuhnya). Lepaskan suara dengan lancar." },
      { h: "ض", name: "Dhad", tip: "Tepi lidah menyentuh geraham atas. Suara penuh dan tebal." },
      { h: "ل", name: "Lam", tip: "Hujung lidah menyentuh gusi gigi atas, suara mengalir di tepi lidah." },
      { h: "ن", name: "Nun", tip: "Hujung lidah menyentuh gusi atas, suara keluar sebahagian melalui hidung." },
      { h: "ر", name: "Ra", tip: "Hujung lidah bergetar sedikit di gusi atas. Jangan tebal sangat, jangan nipis sangat." },
      { h: "ط", name: "Ta", tip: "Hujung lidah menyentuh gusi atas dengan kuat. Suara tebal." },
      { h: "د", name: "Dal", tip: "Hujung lidah menyentuh gusi atas, suara sederhana." },
      { h: "ت", name: "Ta (nipis)", tip: "Hujung lidah menyentuh gusi atas dengan lembut. Suara nipis." },
      { h: "ث", name: "Tsa", tip: "Hujung lidah keluar sedikit menyentuh hujung gigi atas, udara mengalir perlahan." },
      { h: "ذ", name: "Zal", tip: "Hujung lidah di hujung gigi atas dengan getaran suara." },
      { h: "ظ", name: "Zha", tip: "Seperti Zal tetapi suara tebal dan penuh." },
      { h: "س", name: "Sin", tip: "Hujung lidah di belakang gigi bawah, udara berdesir halus." },
      { h: "ز", name: "Zai", tip: "Seperti Sin tetapi dengan getaran suara berdesing." },
      { h: "ص", name: "Sad", tip: "Seperti Sin tetapi suara tebal dan memenuhi mulut." },
    ],
  },
  {
    id: "jauf",
    name: "Al-Jauf",
    arabic: "الجوف",
    malay: "Rongga Mulut",
    diagramLabels: ["Rongga Mulut"],
    letters: [
      { h: "ا", name: "Alif (mad)", tip: "Suara panjang keluar dari rongga mulut yang terbuka, tanpa sentuhan lidah." },
      { h: "و", name: "Wau (mad)", tip: "Suara panjang dengan bibir membulat, keluar dari rongga mulut." },
      { h: "ي", name: "Ya (mad)", tip: "Suara panjang dengan lidah sederhana, keluar dari rongga mulut." },
    ],
  },
  {
    id: "syafatain",
    name: "Asy-Syafatain",
    arabic: "الشفتان",
    malay: "Dua Bibir",
    diagramLabels: ["Bibir Atas", "Bibir Bawah"],
    letters: [
      { h: "ف", name: "Fa", tip: "Bibir bawah menyentuh hujung gigi atas, udara keluar perlahan." },
      { h: "ب", name: "Ba", tip: "Dua bibir bertemu rapat, lepaskan dengan kuat dan jelas." },
      { h: "م", name: "Mim", tip: "Dua bibir bertemu rapat, suara keluar sebahagian melalui hidung." },
      { h: "و", name: "Wau", tip: "Bulatkan dua bibir dan lepaskan suara dengan lancar." },
    ],
  },
  {
    id: "khaisyum",
    name: "Al-Khaisyum",
    arabic: "الخيشوم",
    malay: "Rongga Hidung",
    diagramLabels: ["Rongga Hidung"],
    letters: [
      { h: "غن", name: "Ghunnah", tip: "Suara dengung keluar melalui rongga hidung, tahan selama dua harakat." },
    ],
  },
];

export const ALL_LETTERS = MAKHRAJ_CATEGORIES.flatMap((c) =>
  c.letters.map((l) => ({ ...l, category: c.name }))
);
