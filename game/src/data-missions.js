// data-missions.js — katalog misi SAR gunung berapi KABUT PUNCAK AGUNG.
// Berisi jenis misi, misi inti bernama, kondisi abu/cuaca, pesawat, front abu,
// feat, dan jenjang karier. Semua angka di sini adalah data nyata yang dipakai
// model fisika dan penghitung sortie, bukan hiasan layar.

// Dua belas jenis misi SAR: tiap jenis punya syarat beban, jendela waktu,
// dan risiko dasar yang berbeda, sehingga tujuan sortie benar-benar berganti.
export const MISSION_TYPES = [
  { id: "evakuasi-korban", name: "Evakuasi korban", loadKg: 320, windowMin: 38, risk: 0.82, reward: 420, medal: "Sayap Perak" },
  { id: "drop-medis", name: "Drop medis", loadKg: 140, windowMin: 26, risk: 0.64, reward: 300, medal: "Palang Lereng" },
  { id: "drop-logistik", name: "Drop logistik", loadKg: 480, windowMin: 52, risk: 0.48, reward: 260, medal: "Karung Berani" },
  { id: "winch-lereng", name: "Winch lereng", loadKg: 110, windowMin: 31, risk: 0.91, reward: 510, medal: "Kabel Emas" },
  { id: "angkut-tim", name: "Angkut tim SAR", loadKg: 540, windowMin: 47, risk: 0.55, reward: 340, medal: "Regu Senja" },
  { id: "survei-kawah", name: "Survei kawah", loadKg: 60, windowMin: 22, risk: 0.88, reward: 460, medal: "Mata Kawah" },
  { id: "pemetaan-abu", name: "Pemetaan abu", loadKg: 85, windowMin: 34, risk: 0.61, reward: 310, medal: "Peta Kelabu" },
  { id: "antar-bahan-bakar", name: "Antar bahan bakar", loadKg: 620, windowMin: 58, risk: 0.72, reward: 390, medal: "Drum Terbang" },
  { id: "evakuasi-ternak", name: "Evakuasi ternak", loadKg: 700, windowMin: 64, risk: 0.44, reward: 240, medal: "Kandang Udara" },
  { id: "jemput-pendaki", name: "Jemput pendaki", loadKg: 180, windowMin: 29, risk: 0.79, reward: 440, medal: "Puncak Pulang" },
  { id: "patroli-lahar", name: "Patroli lahar", loadKg: 70, windowMin: 41, risk: 0.69, reward: 330, medal: "Sungai Api" },
  { id: "antar-radio", name: "Antar radio repeater", loadKg: 95, windowMin: 36, risk: 0.52, reward: 290, medal: "Suara Lereng" },
];

// Misi inti bernama: pasangan jenis misi + pos tujuan + muatan khas.
// Kombinasi misi inti x route evakuasi x kondisi abu menghasilkan sortie.
export const CORE_MISSIONS = [
  { name: "Keluarga di Pos Kaliurang", type: 0, post: 1, souls: 6, urgency: 9 },
  { name: "Oksigen untuk tenda medis", type: 1, post: 2, souls: 0, urgency: 8 },
  { name: "Beras dan selimut dusun atas", type: 2, post: 3, souls: 0, urgency: 5 },
  { name: "Korban di bibir jurang lahar", type: 3, post: 4, souls: 1, urgency: 10 },
  { name: "Regu relawan ke pos lereng", type: 4, post: 5, souls: 8, urgency: 6 },
  { name: "Foto dinding kawah retak", type: 5, post: 6, souls: 0, urgency: 7 },
  { name: "Garis sebaran abu sektor barat", type: 6, post: 7, souls: 0, urgency: 4 },
  { name: "Drum solar genset posko", type: 7, post: 8, souls: 0, urgency: 6 },
  { name: "Sapi perah kandang komunal", type: 8, post: 9, souls: 0, urgency: 3 },
  { name: "Pendaki cedera di jalur punggungan", type: 9, post: 10, souls: 2, urgency: 9 },
  { name: "Cek bendungan lahar dingin", type: 10, post: 11, souls: 0, urgency: 7 },
  { name: "Repeater mati di menara pos", type: 11, post: 2, souls: 0, urgency: 5 },
  { name: "Ibu hamil dari dusun terisolasi", type: 0, post: 7, souls: 2, urgency: 10 },
  { name: "Plasma darah kotak dingin", type: 1, post: 5, souls: 0, urgency: 9 },
  { name: "Tenda dan dapur umum", type: 2, post: 8, souls: 0, urgency: 4 },
  { name: "Petugas vulkanologi terjebak", type: 3, post: 6, souls: 3, urgency: 10 },
  { name: "Tim medis ganti sif malam", type: 4, post: 1, souls: 6, urgency: 6 },
  { name: "Termal kubah lava baru", type: 5, post: 4, souls: 0, urgency: 8 },
  { name: "Ketebalan abu atap sekolah", type: 6, post: 9, souls: 0, urgency: 3 },
  { name: "Avtur cadangan heli kecil", type: 7, post: 3, souls: 0, urgency: 5 },
  { name: "Kambing warga lereng selatan", type: 8, post: 11, souls: 0, urgency: 2 },
  { name: "Turis tersesat di hutan pinus", type: 9, post: 8, souls: 4, urgency: 7 },
  { name: "Arus lahar hujan sektor timur", type: 10, post: 10, souls: 0, urgency: 8 },
  { name: "Antena cadangan pos pengamat", type: 11, post: 6, souls: 0, urgency: 6 },
];

// Kondisi abu/cuaca bernama: densitas abu menentukan laju penyumbatan filter
// dan kenaikan EGT; angin dan turbulensi mengubah drag dan jendela mendarat.
export const ASH_CONDITIONS = [
  { name: "Langit bersih lereng", ashDensity: 0.05, windKt: 6, turbulence: 0.1, visibilityKm: 18 },
  { name: "Kabut pagi tipis", ashDensity: 0.18, windKt: 8, turbulence: 0.2, visibilityKm: 9 },
  { name: "Abu halus melayang", ashDensity: 0.34, windKt: 12, turbulence: 0.35, visibilityKm: 6 },
  { name: "Front abu barat", ashDensity: 0.52, windKt: 17, turbulence: 0.5, visibilityKm: 4 },
  { name: "Hujan abu kering", ashDensity: 0.68, windKt: 14, turbulence: 0.55, visibilityKm: 2.6 },
  { name: "Kolom erupsi miring", ashDensity: 0.79, windKt: 21, turbulence: 0.72, visibilityKm: 1.8 },
  { name: "Abu basah lengket", ashDensity: 0.88, windKt: 11, turbulence: 0.6, visibilityKm: 1.4 },
  { name: "Badai abu puncak", ashDensity: 0.97, windKt: 27, turbulence: 0.92, visibilityKm: 0.7 },
];

// Delapan pesawat SAR bernama dengan statistik yang benar-benar beda:
// daya mesin, kapasitas filter, tangki, muatan, dan ketahanan drag kerusakan.
export const AIRCRAFT = [
  { name: "Kutilang SAR", powerKw: 412, filterCapacity: 62, tankL: 520, payloadKg: 640, cruiseKt: 118, dragTolerance: 0.8 },
  { name: "Elang Lereng", powerKw: 505, filterCapacity: 74, tankL: 610, payloadKg: 780, cruiseKt: 132, dragTolerance: 0.9 },
  { name: "Rajawali Abu", powerKw: 588, filterCapacity: 96, tankL: 700, payloadKg: 920, cruiseKt: 141, dragTolerance: 1.1 },
  { name: "Garuda Kecil", powerKw: 366, filterCapacity: 55, tankL: 455, payloadKg: 520, cruiseKt: 109, dragTolerance: 0.7 },
  { name: "Cendrawasih Malam", powerKw: 471, filterCapacity: 81, tankL: 664, payloadKg: 705, cruiseKt: 126, dragTolerance: 1.0 },
  { name: "Merpati Posko", powerKw: 338, filterCapacity: 49, tankL: 430, payloadKg: 470, cruiseKt: 102, dragTolerance: 0.65 },
  { name: "Alap-Alap Kawah", powerKw: 642, filterCapacity: 88, tankL: 590, payloadKg: 815, cruiseKt: 154, dragTolerance: 1.05 },
  { name: "Banteng Udara", powerKw: 694, filterCapacity: 103, tankL: 820, payloadKg: 1150, cruiseKt: 121, dragTolerance: 1.25 },
];

// Front abu bernama yang bergerak melintasi lereng; arah dan kecepatan
// menentukan berapa menit pesawat berada di dalam abu pada tiap route.
export const ASH_FRONTS = [
  { name: "Front Barat Senja", bearingDeg: 262, speedKt: 17, density: 0.75, widthKm: 14 },
  { name: "Front Kaliurang", bearingDeg: 288, speedKt: 12, density: 0.52, widthKm: 9 },
  { name: "Front Punggungan Utara", bearingDeg: 341, speedKt: 21, density: 0.86, widthKm: 18 },
  { name: "Front Lembah Lahar", bearingDeg: 198, speedKt: 9, density: 0.44, widthKm: 7 },
  { name: "Front Kawah Miring", bearingDeg: 315, speedKt: 25, density: 0.93, widthKm: 21 },
];

// Feat bernama: syarat berangka yang dicek dari ledger kampanye.
export const FEATS = [
  "Terobos front pertama", "EGT di atas 680 selamat", "Filter tersisa di bawah 20%",
  "Mendarat crosswind 20 kt", "Go-around tiga kali satu sortie", "Winch tanpa goyang",
  "Enam jiwa satu angkutan", "Drop medis tepat ring", "Terbang malam penuh",
  "Pinjam part tiga posko", "Perbaiki sendiri lima fault", "Tanpa damage sepuluh sortie",
  "Route terpanjang tuntas", "Jendela korban sisa 1 menit", "Bahan bakar tiba di bawah 40 L",
  "Survei kawah saat kolom miring", "Evakuasi ternak penuh", "Radio repeater hidup lagi",
  "Patroli lahar hujan deras", "Pendaki turun sebelum gelap", "Daya tersisa 60% tetap pulang",
  "Drag kerusakan di atas 15%", "Tiga jenis misi satu hari", "Semua pos pernah disinggahi",
  "Front terpadat ditembus", "Mendarat di pos tertinggi", "Skor sortie di atas 900",
  "Karier jenjang empat", "Medal enam jenis misi", "Ledger seratus sortie",
  "Filter diganti di hangar sendiri", "Pulang dengan part pinjaman",
];

// Jenjang karier SAR: syarat sortie, jiwa diselamatkan, dan medal.
export const CAREER_RANKS = [
  { name: "Kadet Lereng", sorties: 0, souls: 0, medals: 0 },
  { name: "Pilot Posko", sorties: 12, souls: 20, medals: 2 },
  { name: "Kapten Evakuasi", sorties: 35, souls: 75, medals: 5 },
  { name: "Komandan Front Abu", sorties: 80, souls: 180, medals: 8 },
  { name: "Legenda Puncak", sorties: 150, souls: 340, medals: 11 },
  { name: "Penjaga Kabut Agung", sorties: 240, souls: 560, medals: 12 },
];

// Membangun satu sortie nyata dari kombinasi misi inti, route evakuasi,
// dan kondisi abu: jarak, ketinggian, beban, jendela, dan suhu awal dihitung.
export function buildSortie(coreMission, evacRoute, condition, aircraft) {
  const type = MISSION_TYPES[coreMission.type];
  const distanceKm = evacRoute.distanceKm;
  const cruiseMin = Math.round((distanceKm / (aircraft.cruiseKt * 1.852)) * 60);
  const ashMinutes = Math.max(0, Math.round(cruiseMin * condition.ashDensity));
  return {
    missionName: coreMission.name,
    typeName: type.name,
    distanceKm,
    cruiseMin,
    ashMinutes,
    altitudeM: evacRoute.cruiseAltitudeM,
    loadKg: type.loadKg,
    windowMin: type.windowMin,
    startEgtC: 585 + Math.round(condition.ashDensity * 40),
    fuelNeedL: Math.round(cruiseMin * 13.5 + type.loadKg * 0.04),
  };
}
