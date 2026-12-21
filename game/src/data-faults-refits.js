// data-faults-refits.js — fault bernama dan katalog refit hangar.
// Tiap fault punya efek fisik berangka (daya, drag, suhu) dan part swap-nya;
// tiap refit punya biaya, efek, dan tradeoff yang terasa di gauge.

// Empat puluh dua fault: nama, sistem, efek fisik, dan part pengganti.
// powerPct negatif = daya hilang, dragPct positif = hambatan bertambah,
// heatPerMin = tambahan kenaikan EGT per menit selama fault aktif.
const FAULT_ROWS = [
  ["Filter abu jenuh", "Filter", -9, 2, 6, "Filter abu cadangan"],
  ["Filter robek sebagian", "Filter", -6, 1, 8, "Filter abu cadangan"],
  ["Intake berkerak abu", "Filter", -11, 3, 7, "Intake ring baru"],
  ["Sensor EGT melayang", "Avionik", 0, 0, 2, "Sensor EGT kalibrasi"],
  ["Kipas pendingin lemah", "Pendingin", -5, 1, 9, "Kipas pendingin besar"],
  ["Radiator berkerak abu", "Pendingin", -7, 2, 8, "Radiator sirip rapat"],
  ["Selang oli retak", "Mesin", -8, 0, 10, "Selang oli baja"],
  ["Turbo lag parah", "Mesin", -13, 1, 5, "Turbo respons cepat"],
  ["Injektor kotor abu", "Mesin", -10, 0, 6, "Injektor presisi"],
  ["Baling tergerus abu", "Propeler", -7, 6, 1, "Baling-baling komposit"],
  ["Spinner retak", "Propeler", -3, 4, 0, "Spinner aluminium"],
  ["Sayap kiri penyok", "Rangka", -2, 8, 0, "Panel sayap rata"],
  ["Flap kanan seret", "Rangka", -1, 7, 0, "Aktuator flap baru"],
  ["Rudder trim macet", "Rangka", 0, 5, 0, "Kabel rudder baru"],
  ["Roda hidung oleng", "Rangka", 0, 3, 0, "Garpu roda hidung"],
  ["Winch kabel kusut", "Winch", 0, 2, 0, "Drum winch anti-kusut"],
  ["Winch motor panas", "Winch", -4, 1, 4, "Motor winch torsi"],
  ["Lampu sorot mati", "Lampu", 0, 1, 0, "Lampu sorot LED ganda"],
  ["Avionik GPS melompat", "Avionik", 0, 0, 0, "GPS multi-konstelasi"],
  ["Radio utama berdesis", "Avionik", 0, 0, 0, "Radio anti-abu"],
  ["Pitot tersumbat abu", "Avionik", -2, 2, 0, "Pitot berpemanas"],
  ["Tangki bocor halus", "Bahan bakar", -3, 0, 3, "Tangki lapisan ganda"],
  ["Pompa BBM lemah", "Bahan bakar", -9, 0, 4, "Pompa bahan bakar ganda"],
  ["Filter BBM kotor", "Bahan bakar", -8, 0, 5, "Filter bahan bakar bening"],
  // Nama fault dijaga ringkas agar codex menampilkan nama penuh tanpa potong.
  ["Knalpot retak", "Mesin", -6, 2, 7, "Knalpot titanium"],
  ["Mount mesin longgar", "Mesin", -5, 3, 6, "Mount mesin karet keras"],
  ["Alternator drop", "Listrik", -4, 0, 3, "Alternator arus besar"],
  ["Baterai soak dingin", "Listrik", -2, 0, 1, "Baterai lithium SAR"],
  ["Kabin bocor tekanan", "Rangka", -1, 4, 0, "Segel kabin rapat"],
  ["Pintu kargo bergetar", "Rangka", 0, 6, 0, "Kait pintu kargo baja"],
  ["Skid darat bengkok", "Rangka", 0, 5, 0, "Skid pegas"],
  ["Oksigen medis bocor", "Medis", 0, 1, 0, "Tabung oksigen komposit"],
  ["Tandu lipat macet", "Medis", 0, 1, 0, "Tandu rel cepat"],
  ["Monitor pasien redup", "Medis", 0, 0, 0, "Monitor pasien terang"],
  ["Pendingin oli jenuh", "Pendingin", -6, 1, 9, "Pendingin oli sirip lebar"],
  ["Ventilasi mampat", "Filter", -3, 1, 5, "Ventilasi filter HEPA"],
  ["Antena repeater patah", "Avionik", 0, 2, 0, "Antena repeater lentur"],
  ["Kompas menyimpang", "Avionik", 0, 0, 0, "Kompas digital terkalibrasi"],
  ["Rem roda aus", "Rangka", 0, 2, 0, "Kampas rem keramik"],
  ["Strut suspensi lemah", "Rangka", 0, 4, 0, "Strut suspensi gas"],
  ["Kaca kokpit buram abu", "Rangka", 0, 1, 0, "Kaca kokpit anti-abu"],
  ["Pipa statik lembap", "Avionik", -1, 1, 1, "Pipa statik kering"],
];

export const FAULTS = FAULT_ROWS.map((row, i) => ({
  id: i,
  name: row[0],
  system: row[1],
  powerPct: row[2],
  dragPct: row[3],
  heatPerMin: row[4],
  swapPart: row[5],
  repairCost: 90 + ((i * 37) % 260),
  repairHours: 1 + (i % 5),
}));

// Katalog refit: delapan kategori, masing-masing enam tingkat bernama.
// Efek ditulis sebagai delta gauge: filter, EGT, drag, berat, daya, tangki.
const REFIT_CATEGORIES = [
  ["Filter abu", "filterPct", [8, 14, 20, 27, 34, 42], "berat naik"],
  ["Pendingin mesin", "egtC", [-12, -22, -31, -40, -48, -57], "drag naik"],
  ["Tangki tambahan", "tankL", [40, 75, 110, 150, 195, 245], "berat naik"],
  ["Winch", "winchKg", [60, 110, 165, 225, 290, 360], "daya terkuras"],
  ["Lampu sorot", "lampM", [120, 210, 310, 420, 540, 680], "listrik naik"],
  ["Avionik", "navPct", [6, 12, 18, 25, 32, 40], "biaya rawat"],
  ["Rangka", "dragPct", [-2, -4, -6, -8, -10, -12], "berat naik"],
  ["Medis", "medBay", [1, 2, 3, 4, 5, 6], "ruang kargo turun"],
];
const REFIT_TIERS = ["Posko", "Lereng", "Senja", "Kawah", "Puncak", "Agung"];

export const REFITS = [];
for (const [category, effectKey, effects, tradeoff] of REFIT_CATEGORIES) {
  effects.forEach((effect, tier) => {
    REFITS.push({
      category,
      name: `${category} ${REFIT_TIERS[tier]}`,
      tier: tier + 1,
      effectKey,
      effect,
      cost: 120 + tier * 140 + category.length * 9,
      weightKg: 6 + tier * 7,
      tradeoff,
    });
  });
}

// Label efek fisik refit per kategori, supaya katalog hangar terbaca
// sebagai akibat nyata di gauge, bukan angka efek mentah tanpa satuan.
// Filter memperlambat penyumbatan, pendingin menurunkan EGT jelajah,
// avionik mengecilkan error heading, medis memperpanjang stabil korban.
export function refitEffectLabel(refit) {
  const e = refit.effect;
  switch (refit.category) {
    case "Filter abu": return `kapasitas filter +${e}% · sumbatan melambat`;
    case "Pendingin mesin": return `EGT jelajah ${e}°C · batas panas naik`;
    case "Tangki tambahan": return `bahan bakar +${e} L · jangkauan naik`;
    case "Winch": return `daya angkat +${e} kg · hover lebih berat`;
    case "Lampu sorot": return `jarak pandang ring +${e} m`;
    case "Avionik": return `error heading −${(e / 10).toFixed(1).replace(".", ",")}°`;
    case "Rangka": return `drag rangka ${e}% · jelajah lebih ringan`;
    case "Medis": return `korban stabil +${e * 10} mnt · tandu siap`;
    default: return "efek gauge terukur";
  }
}

// Part pinjaman dari pesawat posko lain: gratis, tetapi mengubah suhu,
// drag, dan berat secara terukur, plus risiko fault turunan selama dipakai.
export const BORROWABLE_PARTS = [
  { name: "Filter abu Merpati Posko", fromAircraft: "Merpati Posko", egtDeltaC: 14, dragDeltaPct: 3, weightDeltaKg: 42, derivedFaultRiskPct: 12 },
  { name: "Kipas pendingin Elang Lereng", fromAircraft: "Elang Lereng", egtDeltaC: -9, dragDeltaPct: 4, weightDeltaKg: 28, derivedFaultRiskPct: 9 },
  { name: "Baling-baling Alap-Alap Kawah", fromAircraft: "Alap-Alap Kawah", egtDeltaC: 6, dragDeltaPct: -2, weightDeltaKg: 35, derivedFaultRiskPct: 15 },
  { name: "Winch Banteng Udara", fromAircraft: "Banteng Udara", egtDeltaC: 11, dragDeltaPct: 5, weightDeltaKg: 64, derivedFaultRiskPct: 10 },
  { name: "Radiator Rajawali Abu", fromAircraft: "Rajawali Abu", egtDeltaC: -16, dragDeltaPct: 6, weightDeltaKg: 51, derivedFaultRiskPct: 8 },
  { name: "Tangki perut Garuda Kecil", fromAircraft: "Garuda Kecil", egtDeltaC: 4, dragDeltaPct: 7, weightDeltaKg: 88, derivedFaultRiskPct: 13 },
];

// Menjumlahkan efek fault aktif menjadi delta gauge untuk model fisika.
export function faultTotals(activeFaultIds) {
  const totals = { powerPct: 0, dragPct: 0, heatPerMin: 0 };
  for (const id of activeFaultIds) {
    const fault = FAULTS[id];
    if (!fault) continue;
    totals.powerPct += fault.powerPct;
    totals.dragPct += fault.dragPct;
    totals.heatPerMin += fault.heatPerMin;
  }
  return totals;
}
