// game-state.js — keadaan kampanye: misi aktif, keputusan, skor, ledger.
// Layar game, kokpit, codex, dan hangar membaca keadaan yang sama dari sini,
// sehingga angka di tiap frame berasal dari satu sumber yang konsisten.

import { AIRCRAFT, CORE_MISSIONS, MISSION_TYPES, ASH_CONDITIONS, FEATS, CAREER_RANKS } from "./data-missions.js";
import { EVAC_ROUTES, allDirectedRoutes } from "./data-posts-routes.js";
import { FAULTS, REFITS, BORROWABLE_PARTS } from "./data-faults-refits.js";
import { initialFlightState } from "./flight-model.js";
import { forecastRouteChoice, fuelPlan } from "./physics-ash-engine.js";

// Skala kampanye dihitung dari data terbangun, bukan diketik di layar.
export function campaignScale() {
  return {
    sorties: CORE_MISSIONS.length * EVAC_ROUTES.length * ASH_CONDITIONS.length,
    routes: allDirectedRoutes().length,
    missionTypes: MISSION_TYPES.length,
    faults: FAULTS.length,
    refits: REFITS.length,
  };
}

// Strip skala raksasa yang tampil di footer tiap frame.
export function scaleStripText() {
  const s = campaignScale();
  return `${formatId(s.sorties)} sortie · ${s.routes} route · ${s.missionTypes} jenis misi · ${s.faults} fault · ${s.refits} refit`;
}

// Format ribuan gaya Indonesia: 1728 menjadi 1.728.
export function formatId(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Keadaan awal kampanye: pesawat Rajawali Abu, misi evakuasi keluarga,
// front barat senja di depan, dan ledger sortie sebelumnya.
export function createCampaign() {
  const aircraft = AIRCRAFT[2];
  const flight = initialFlightState(aircraft);
  return {
    aircraft,
    flight,
    screen: "cover",
    paused: false,
    mission: CORE_MISSIONS[0],
    missionType: MISSION_TYPES[0],
    checklist: [
      { label: "Muatan tandu + oksigen", done: true },
      { label: "Filter abu dicek 71%", done: true },
      { label: "Radio Pos Kaliurang kontak", done: true },
      { label: "Keputusan front: terobos / memutar", done: false },
      { label: "Ring evakuasi terlihat", done: false },
    ],
    radioLog: [
      "Pos Kaliurang: enam jiwa menunggu, abu makin tebal.",
      "Posko Induk: jendela evakuasi 38 menit, jaga EGT di bawah 700.",
    ],
    ledger: [
      { sortie: "Evakuasi Pos Tenda Medis", result: "6 jiwa", score: 412, egtPeakC: 664 },
      { sortie: "Drop medis Dusun Atas", result: "tepat ring", score: 358, egtPeakC: 641 },
      { sortie: "Winch Bibir Jurang", result: "1 jiwa", score: 470, egtPeakC: 689 },
    ],
    soulsSaved: 47,
    sortiesFlown: 23,
    medalsEarned: 5,
    funds: 2860,
    activeFaultIds: [0, 5],
    borrowedPart: null,
    message: "",
  };
}

// Dua pilihan keputusan di depan front abu, dengan forecast dari model fisika.
// Terobos: cepat, abu padat. Memutar: lama, abu tipis, jendela menipis.
export function frontDecisionChoices(campaign) {
  const state = campaign.flight;
  const pierce = forecastRouteChoice(state, {
    label: "TEROBOS front barat",
    ashDensity: 0.75, ashMinutes: 6, totalMinutes: 9, burnPerMin: 13,
  });
  const detour = forecastRouteChoice(state, {
    label: "MEMUTAR lembah Kaliurang",
    ashDensity: 0.25, ashMinutes: 11, totalMinutes: 16, burnPerMin: 12,
  });
  return [pierce, detour];
}

// Forecast angin dan abu per leg route terobos: menit tiap leg menjumlah
// ke total pilihan terobos, dan hanya leg front yang menaikkan EGT.
// Leg lepas landas bersih, leg front padat, leg approach ber-crosswind.
export function routeLegForecast(campaign) {
  const pierce = frontDecisionChoices(campaign)[0];
  return {
    totalMinutes: pierce.totalMinutes,
    ashMinutes: pierce.ashMinutes,
    egtRise: pierce.egtRise,
    legs: [
      { name: "lepas posko", minutes: 1, windKt: 10, ashDensity: 0.08, note: "buritan" },
      { name: "front barat", minutes: pierce.ashMinutes, windKt: 18, ashDensity: 0.75, note: `EGT +${pierce.egtRise}°C` },
      { name: "approach ring", minutes: 2, windKt: 18, ashDensity: 0.2, note: "cross kiri" },
    ],
  };
}

// Jejak recorder sortie berjalan: EGT naik dan filter turun menit demi
// menit sejak lepas posko, berakhir persis di angka gauge sekarang.
// Grafik kokpit menggambar dua garis ini melawan batas EGT aman.
export function recorderTrace(campaign) {
  const f = campaign.flight;
  const startEgt = 585;
  const startFilter = 100;
  const points = [];
  for (let minute = 0; minute <= 8; minute++) {
    const t = minute / 8;
    points.push({
      minute,
      egtC: Math.round(startEgt + (f.egtC - startEgt) * t * t * 0.6 + (f.egtC - startEgt) * t * 0.4),
      filterPct: Math.round(startFilter + (f.filterPct - startFilter) * t),
    });
  }
  points[points.length - 1] = { minute: 8, egtC: Math.round(f.egtC), filterPct: Math.round(f.filterPct) };
  return { points, egtLimitC: 700, startEgt, startFilter };
}

// Status armada SAR lain di hangar: siapa siap, siapa rusak, siapa yang
// part-nya bisa dipinjam — keputusan pinjam tidak lagi buta konteks.
export function fleetStatusBoard(campaign) {
  return [
    { aircraft: campaign.aircraft.name, status: "KAMU · fault filter", color: "bad" },
    { aircraft: "Merpati Posko", status: "siap · filter ditawarkan", color: "good" },
    { aircraft: "Elang Lereng", status: "rusak · radiator kerak", color: "warn" },
    { aircraft: "Banteng Udara", status: "siap · angkut berat", color: "good" },
    { aircraft: "Alap-Alap Kawah", status: "pinjam · winch posko lain", color: "warn" },
  ];
}

// Pilihan muatan sebelum berangkat: muatan penuh menolong korban tetapi
// menambah berat dan drag; muatan ringan menjaga EGT dan daya.
// Berat akhir dihitung dari berat pesawat sekarang, aritmetika tutup.
export function payloadChoiceOptions(campaign) {
  const baseWeightKg = campaign.flight.weightKg;
  return [
    {
      key: "[3]", label: "MUATAN PENUH tandu + oksigen",
      loadKg: 320, weightAfterKg: baseWeightKg + 320,
      dragDeltaPct: 2, egtDeltaC: 9, note: "korban stabil selama evakuasi",
    },
    {
      key: "[4]", label: "MUATAN RINGAN medis saja",
      loadKg: 140, weightAfterKg: baseWeightKg + 140,
      dragDeltaPct: 1, egtDeltaC: 4, note: "mesin lebih dingin, tandu menyusul",
    },
  ];
}

// Rencana bahan bakar sortie aktif untuk panel perencana di kokpit.
export function activeFuelPlan(campaign) {
  return fuelPlan(campaign.flight, 9, 13);
}

// Jenjang karier saat ini dari ledger: sortie, jiwa, dan medal.
export function currentRank(campaign) {
  let rank = CAREER_RANKS[0];
  for (const candidate of CAREER_RANKS) {
    if (campaign.sortiesFlown >= candidate.sorties
      && campaign.soulsSaved >= candidate.souls
      && campaign.medalsEarned >= candidate.medals) rank = candidate;
  }
  return rank;
}

// Feat yang sudah terbuka menurut angka kampanye (sebagian dari katalog).
export function unlockedFeats(campaign) {
  const count = Math.min(FEATS.length, 4 + Math.floor(campaign.sortiesFlown / 3));
  return FEATS.slice(0, count);
}

// Pilihan hangar untuk fault filter jenuh: perbaiki sendiri atau pinjam part.
export function hangarChoices(campaign) {
  const fault = FAULTS[0];
  const borrowed = BORROWABLE_PARTS[0];
  return {
    fault,
    fixOwn: {
      label: "PERBAIKI SENDIRI",
      cost: fault.repairCost,
      hours: fault.repairHours,
      fundsAfter: campaign.funds - fault.repairCost,
      note: "Filter baru, EGT kembali normal, tanpa risiko turunan.",
    },
    borrow: {
      label: "PINJAM PART POSKO LAIN",
      part: borrowed,
      cost: 0,
      note: "Gratis dan langsung terbang, gauge berubah, ada risiko fault turunan.",
    },
  };
}
