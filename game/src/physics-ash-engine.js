// physics-ash-engine.js — mekanik fisik inti KABUT PUNCAK AGUNG.
// Abu vulkanik menyumbat filter dan memanaskan mesin: tiap menit di front abu
// menaikkan EGT dan menurunkan daya tersedia secara terukur, kerusakan
// permukaan menambah drag, part pinjaman mengubah suhu/drag/berat berangka.
// Semua forecast dihitung dari laju ini supaya aritmetikanya selalu tutup.

// Laju per menit di dalam abu pada densitas tertentu (0..1).
// Densitas 0,75 memberi +9 C/menit, daya -2%/menit, filter -4%/menit.
export function ashRatesPerMinute(ashDensity, filterCapacity) {
  const capacityFactor = 80 / Math.max(40, filterCapacity);
  return {
    egtPerMin: Math.round(ashDensity * 12 * capacityFactor * 10) / 10,
    powerLossPerMin: Math.round(ashDensity * 2.7 * capacityFactor * 10) / 10,
    filterClogPerMin: Math.round(ashDensity * 5.3 * capacityFactor * 10) / 10,
  };
}

// Forecast satu pilihan route: dari keadaan sekarang, selama menit di abu,
// hitung EGT akhir, daya akhir, filter akhir, dan bahan bakar tiba.
// Persamaan yang ditampilkan di panel memakai angka hasil fungsi ini.
export function forecastRouteChoice(state, choice) {
  const rates = ashRatesPerMinute(choice.ashDensity, state.filterCapacity);
  const ashMin = choice.ashMinutes;
  const egtRise = Math.round(rates.egtPerMin * ashMin);
  const powerLoss = Math.round(rates.powerLossPerMin * ashMin);
  const filterLoss = Math.round(rates.filterClogPerMin * ashMin);
  const fuelBurn = Math.round(choice.totalMinutes * choice.burnPerMin);
  return {
    label: choice.label,
    ashMinutes: ashMin,
    totalMinutes: choice.totalMinutes,
    egtPerMin: rates.egtPerMin,
    egtStart: state.egtC,
    egtRise,
    egtEnd: state.egtC + egtRise,
    powerStart: state.powerPct,
    powerLoss,
    powerEnd: state.powerPct - powerLoss,
    filterStart: state.filterPct,
    filterLoss,
    filterEnd: Math.max(0, state.filterPct - filterLoss),
    fuelStart: state.fuelL,
    fuelBurn,
    fuelEnd: state.fuelL - fuelBurn,
    windowLeftMin: state.windowMin - choice.totalMinutes,
  };
}

// Drag total: drag dasar + kerusakan permukaan + fault + part pinjaman.
// Tiap 10% damage permukaan menambah 3% drag; angka ini tampil di gauge.
export function totalDragPct(state) {
  const damageDrag = Math.round(state.damagePct * 0.3);
  return {
    base: 4,
    damageDrag,
    faultDrag: state.faultDragPct || 0,
    borrowedDrag: state.borrowedDragPct || 0,
    total: 4 + damageDrag + (state.faultDragPct || 0) + (state.borrowedDragPct || 0),
  };
}

// Daya tersedia sesaat: daya mesin dikurangi penyumbatan filter, fault,
// dan drag berlebih di atas ambang; tidak pernah di bawah 35%.
export function availablePowerPct(state) {
  const clogPenalty = Math.round((100 - state.filterPct) * 0.22);
  const dragPenalty = Math.max(0, totalDragPct(state).total - 10);
  return Math.max(35, 100 - clogPenalty + (state.faultPowerPct || 0) - dragPenalty);
}

// Langkah fisika satu detik terbang: abu menyumbat, EGT mengejar target,
// bahan bakar terbakar sebanding throttle dan drag.
export function stepAshEngine(state, dtSeconds, inAshDensity) {
  const dtMin = dtSeconds / 60;
  if (inAshDensity > 0.03) {
    const rates = ashRatesPerMinute(inAshDensity, state.filterCapacity);
    state.filterPct = Math.max(0, state.filterPct - rates.filterClogPerMin * dtMin);
    state.egtC += rates.egtPerMin * dtMin;
  } else {
    // Di udara bersih filter tidak pulih, tetapi EGT turun menuju jelajah.
    const cruiseEgt = 585 + state.throttle * 90;
    state.egtC += (cruiseEgt - state.egtC) * Math.min(1, dtSeconds * 0.08);
  }
  state.egtC += (state.faultHeatPerMin || 0) * dtMin;
  const burnPerMin = 6 + state.throttle * 11 + totalDragPct(state).total * 0.12;
  state.fuelL = Math.max(0, state.fuelL - burnPerMin * dtMin);
  state.powerPct = availablePowerPct(state);
  return state;
}

// Perencana bahan bakar: bakar pergi + cadangan go-around + margin pulang,
// dibandingkan isi tangki; hasil negatif berarti harus kurangi beban/route.
export function fuelPlan(state, routeMinutes, burnPerMin) {
  const outbound = Math.round(routeMinutes * burnPerMin);
  const goAroundReserve = 65;
  const returnReserve = Math.round(outbound * 0.55);
  const needed = outbound + goAroundReserve + returnReserve;
  return { outbound, goAroundReserve, returnReserve, needed, margin: state.fuelL - needed };
}

// Akibat part pinjaman pada gauge: suhu, drag, berat sebelum dan sesudah.
export function borrowedPartEffect(state, part) {
  return {
    egtBefore: state.egtC,
    egtAfter: state.egtC + part.egtDeltaC,
    dragBefore: totalDragPct(state).total,
    dragAfter: totalDragPct(state).total + part.dragDeltaPct,
    weightBeforeKg: state.weightKg,
    weightAfterKg: state.weightKg + part.weightDeltaKg,
    riskPct: part.derivedFaultRiskPct,
  };
}
