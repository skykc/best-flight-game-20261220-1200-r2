// flight-model.js — model terbang chase view KABUT PUNCAK AGUNG.
// Throttle, pitch, dan belok menjawab di semua kecepatan; daya tersedia dari
// mesin berfilter abu membatasi tanjakan, drag kerusakan menggerus kecepatan,
// dan pendaratan dinilai dari sink rate, crosswind, dan posisi ring target.

import { stepAshEngine, totalDragPct } from "./physics-ash-engine.js";

// Keadaan terbang awal satu sortie evakuasi di atas lereng senja.
export function initialFlightState(aircraft) {
  return {
    throttle: 0.72,
    pitchDeg: 2,
    bankDeg: 0,
    speedKt: 118,
    altitudeM: 1860,
    headingDeg: 342,
    verticalSpeedMs: 1.8,
    xKm: -2.4,
    yKm: 8.2,
    egtC: 612,
    powerPct: 88,
    filterPct: 71,
    filterCapacity: 80,
    fuelL: 420,
    damagePct: 18,
    faultDragPct: 3,
    faultPowerPct: -4,
    faultHeatPerMin: 2,
    borrowedDragPct: 0,
    weightKg: 2140,
    windowMin: 38,
    score: 1240,
    refitsOwned: 17,
    eruptionClockSec: 14 * 60 + 32,
    aircraftName: aircraft.name,
  };
}

// Satu langkah model: input pilot, aerodinamika sederhana, lalu mesin abu.
// Kecepatan mengejar target dari throttle x daya tersedia dikurangi drag.
export function stepFlight(state, input, dtSeconds, ashDensityHere) {
  state.throttle = clamp(state.throttle + input.throttleDelta * dtSeconds * 0.55, 0, 1);
  state.pitchDeg = clamp(state.pitchDeg + input.pitchDelta * dtSeconds * 26, -14, 16);
  state.bankDeg = clamp(state.bankDeg + input.bankDelta * dtSeconds * 55, -38, 38);
  if (input.bankDelta === 0) state.bankDeg *= Math.max(0, 1 - dtSeconds * 1.6);
  if (input.pitchDelta === 0) state.pitchDeg *= Math.max(0, 1 - dtSeconds * 0.7);

  const drag = totalDragPct(state).total;
  const targetSpeed = 42 + state.throttle * (state.powerPct / 100) * 118 - drag * 0.9 - Math.max(0, state.pitchDeg) * 1.6;
  state.speedKt += (targetSpeed - state.speedKt) * Math.min(1, dtSeconds * 0.55);
  state.speedKt = clamp(state.speedKt, 38, 172);

  // Belok dari bank; makin cepat makin lebar radiusnya, terasa di heading.
  const turnRate = (state.bankDeg / 38) * (26 - state.speedKt * 0.07);
  state.headingDeg = (state.headingDeg + turnRate * dtSeconds + 360) % 360;

  // Tanjakan dibatasi daya: filter tersumbat berarti pitch tak lagi menolong.
  const climbAuthority = (state.powerPct - 45) / 55;
  state.verticalSpeedMs = state.pitchDeg * 0.62 * Math.max(0.15, climbAuthority)
    + (state.speedKt - 96) * 0.035 - drag * 0.05;
  state.altitudeM = Math.max(760, state.altitudeM + state.verticalSpeedMs * dtSeconds);

  const rad = (state.headingDeg * Math.PI) / 180;
  const kmPerSec = (state.speedKt * 1.852) / 3600;
  state.xKm += Math.sin(rad) * kmPerSec * dtSeconds;
  state.yKm += Math.cos(rad) * kmPerSec * dtSeconds;
  state.eruptionClockSec = Math.max(0, state.eruptionClockSec - dtSeconds);
  state.windowMin = Math.max(0, state.windowMin - dtSeconds / 60);

  stepAshEngine(state, dtSeconds, ashDensityHere);
  return state;
}

// Densitas abu di posisi pesawat: front barat senja menutupi koridor tengah.
export function ashDensityAt(state) {
  const inFrontBand = state.yKm > 9.5 && state.yKm < 15.5 && state.xKm > -7 && state.xKm < 3;
  if (!inFrontBand) return 0.08;
  const depth = 1 - Math.abs(state.yKm - 12.5) / 3;
  return Math.round((0.35 + depth * 0.45) * 100) / 100;
}

// Penilaian pendaratan di ring target: sink, crosswind, dan sisa jendela.
export function judgeLanding(state, crosswindKt, ringErrorM) {
  const sink = Math.abs(Math.min(0, state.verticalSpeedMs));
  let verdict = "Mendarat bersih";
  let points = 320;
  if (sink > 3.4 || ringErrorM > 90) { verdict = "Mendarat keras, gear bengkok"; points = 90; }
  else if (sink > 2.2 || crosswindKt > 18 || ringErrorM > 45) { verdict = "Mendarat kasar tapi selamat"; points = 190; }
  const windowBonus = Math.round(state.windowMin * 4);
  return { verdict, points, windowBonus, total: points + windowBonus };
}

// Go-around: biaya bahan bakar dan EGT yang harus dibayar untuk putaran lagi.
export function goAroundCost(state) {
  const fuelCostL = 65;
  const egtRiseC = 18;
  return {
    fuelCostL,
    fuelAfterL: state.fuelL - fuelCostL,
    egtRiseC,
    egtAfterC: state.egtC + egtRiseC,
    windowCostMin: 4,
    windowAfterMin: Math.max(0, state.windowMin - 4),
  };
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
