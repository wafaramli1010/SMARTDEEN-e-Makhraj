// Fungsi sedia ada (jika ada) kekalkan, dan tambah kod ini di bawahnya:

export interface UserRecord {
  module: string; // cth: "Pasangan Keliru", "Semak Kendiri"
  score: number;  // cth: 90
  details: string;// cth: "Ha Pedas vs Ha Besar"
  date: string;   // cth: "17 Nov 2026"
}

// Ambil senarai rekod mengikut emel pengguna yang sedang log masuk
export function getUserRecords(email: string): UserRecord[] {
  try {
    const allRecords = JSON.parse(localStorage.getItem("emakhraj_all_records") || "{}");
    return allRecords[email] || [];
  } catch (e) {
    return [];
  }
}

// Simpan rekod markah baru selepas selesai latihan
export function saveUserRecord(email: string, moduleName: string, score: number, details: string) {
  try {
    const allRecords = JSON.parse(localStorage.getItem("emakhraj_all_records") || "{}");
    
    if (!allRecords[email]) {
      allRecords[email] = [];
    }

    const newRecord: UserRecord = {
      module: moduleName,
      score,
      details,
      date: new Date().toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })
    };

    allRecords[email].unshift(newRecord);
    localStorage.setItem("emakhraj_all_records", JSON.stringify(allRecords));
  } catch (e) {
    console.error("Gagal simpan rekod:", e);
  }
}