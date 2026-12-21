// render-hud.js — instrumen menyala, panel keputusan, dan strip skala.
// Gauge EGT, daya, filter, drag, bahan bakar, tape altitude/speed/heading,
// jam erupsi, checklist, radio SAR, dan forecast yang aritmetikanya tutup.

import { PALETTE, VIEW_W, VIEW_H } from "./render-world.js";
import { scaleStripText, formatId, frontDecisionChoices, activeFuelPlan } from "./game-state.js";
import { goAroundCost } from "./flight-model.js";
import { totalDragPct } from "./physics-ash-engine.js";

// Judul entry persis seperti spec, tampil di cover dan README.
export const ENTRY_TITLE = "KABUT PUNCAK AGUNG — abu menyumbat filter, mesin memanas: 1.728 sortie, 132 route, 12 jenis misi, 42 fault, 48 refit";

// Panel kaca gelap bertepi oranye untuk semua blok HUD.
export function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(title, x + 14, y + 24);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Bar gauge horizontal dengan label, nilai, dan warna status.
export function drawGaugeBar(ctx, x, y, w, label, valueText, fraction, color) {
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText(label, x, y);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(valueText, x + w, y);
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, x, y + 6, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y + 6, Math.max(8, w * Math.min(1, fraction)), 11, 5); ctx.fill();
}

// Tape vertikal altitude/speed dengan nilai tengah menyala.
function drawTape(ctx, x, y, label, value, unit, step) {
  drawPanel(ctx, x, y, 92, 168, null);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x + 46, y + 20);
  ctx.font = "15px system-ui, sans-serif";
  for (let i = -2; i <= 2; i++) {
    const yy = y + 92 + i * 27;
    ctx.fillStyle = i === 0 ? PALETTE.warn : PALETTE.dim;
    ctx.font = i === 0 ? "bold 19px system-ui, sans-serif" : "15px system-ui, sans-serif";
    ctx.fillText(String(Math.round(value + i * step)), x + 46, yy);
  }
  ctx.strokeStyle = PALETTE.warn; ctx.lineWidth = 2;
  ctx.strokeRect(x + 8, y + 70, 76, 32);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(unit, x + 46, y + 156);
  ctx.textAlign = "left";
}

// Kompas heading strip di atas tengah.
function drawHeadingStrip(ctx, headingDeg) {
  drawPanel(ctx, 490, 64, 300, 46, null);
  ctx.textAlign = "center";
  for (let offset = -40; offset <= 40; offset += 10) {
    const deg = Math.round((headingDeg + offset + 360) % 360);
    const x = 640 + offset * 3.4;
    ctx.fillStyle = offset === 0 ? PALETTE.warn : PALETTE.dim;
    ctx.font = offset === 0 ? "bold 19px system-ui, sans-serif" : "14px system-ui, sans-serif";
    const label = deg === 0 ? "U" : deg === 90 ? "T" : deg === 180 ? "S" : deg === 270 ? "B" : String(deg).padStart(3, "0");
    ctx.fillText(label, x, 94);
  }
  ctx.fillStyle = PALETTE.warn;
  ctx.beginPath(); ctx.moveTo(640, 66); ctx.lineTo(632, 56); ctx.lineTo(648, 56); ctx.closePath(); ctx.fill();
  ctx.textAlign = "left";
}

// Footer strip skala raksasa di semua frame.
export function drawScaleFooter(ctx) {
  ctx.fillStyle = "rgba(12,10,24,0.94)";
  ctx.fillRect(0, VIEW_H - 40, VIEW_W, 40);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(scaleStripText(), VIEW_W / 2, VIEW_H - 13);
  ctx.textAlign = "left";
}

// Kepala judul cover: nama, mekanik satu kalimat, jam erupsi, skor.
function drawCoverHeader(ctx, campaign) {
  ctx.fillStyle = "rgba(12,10,24,0.82)";
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = "#ffe3ae";
  ctx.font = "bold 27px system-ui, sans-serif";
  ctx.fillText("KABUT PUNCAK AGUNG", 18, 32);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Abu menyumbat filter, mesin memanas — EGT naik, daya turun, tiap menit di front abu terukur di gauge.", 18, 52);
  const clock = campaign.flight.eruptionClockSec;
  const mm = String(Math.floor(clock / 60)).padStart(2, "0");
  const ss = String(Math.floor(clock % 60)).padStart(2, "0");
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.bad;
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText(`ERUPSI ${mm}:${ss}`, VIEW_W - 18, 30);
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText(`SKOR ${formatId(campaign.flight.score)} · REFITS ${campaign.flight.refitsOwned}/48`, VIEW_W - 18, 52);
  ctx.textAlign = "left";
}

// Kolom instrumen kiri cover: tape + gauge menyala.
function drawInstrumentColumn(ctx, campaign) {
  const f = campaign.flight;
  drawTape(ctx, 16, 150, "ALTITUDE", f.altitudeM, "meter", 60);
  drawTape(ctx, 118, 150, "SPEED", f.speedKt, "knot", 10);
  drawPanel(ctx, 16, 330, 194, 196, "MESIN BERABU");
  const drag = totalDragPct(f);
  drawGaugeBar(ctx, 30, 380, 166, "EGT", `${Math.round(f.egtC)}°C`, f.egtC / 760, f.egtC > 670 ? PALETTE.bad : PALETTE.warn);
  drawGaugeBar(ctx, 30, 420, 166, "DAYA", `${Math.round(f.powerPct)}%`, f.powerPct / 100, PALETTE.good);
  drawGaugeBar(ctx, 30, 460, 166, "FILTER", `${Math.round(f.filterPct)}%`, f.filterPct / 100, PALETTE.cyan);
  drawGaugeBar(ctx, 30, 500, 166, "DRAG", `${drag.total}%`, drag.total / 30, PALETTE.bad);
  drawPanel(ctx, 16, 536, 194, 64, null);
  drawGaugeBar(ctx, 30, 562, 166, "BAHAN BAKAR", `${Math.round(f.fuelL)} L`, f.fuelL / 700, PALETTE.warn);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`DAMAGE ${f.damagePct}% · drag +${drag.damageDrag}%`, 30, 592);
}

// Panel keputusan kanan cover: dua pilihan dengan forecast tutup aritmetika.
function drawDecisionPanel(ctx, campaign) {
  const [pierce, detour] = frontDecisionChoices(campaign);
  drawPanel(ctx, 872, 126, 392, 316, "DECISION — FRONT ABU DI DEPAN");
  ctx.font = "15px system-ui, sans-serif";
  let y = 182;
  for (const [choice, key, color] of [[pierce, "[1]", PALETTE.bad], [detour, "[2]", PALETTE.good]]) {
    ctx.fillStyle = color;
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(`${key} ${choice.label} · ${choice.totalMinutes} mnt`, 890, y);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "15.5px system-ui, sans-serif";
    ctx.fillText(`EGT ${choice.egtStart} + ${choice.egtPerMin}°/mnt × ${choice.ashMinutes} = ${choice.egtEnd}°C`, 890, y + 24);
    ctx.fillText(`Daya ${choice.powerStart}% − ${choice.powerLoss}% = ${choice.powerEnd}% · Filter ${choice.filterStart}% − ${choice.filterLoss}% = ${choice.filterEnd}%`, 890, y + 46);
    ctx.fillText(`Fuel ${choice.fuelStart} − ${choice.fuelBurn} = ${choice.fuelEnd} L · jendela sisa ${choice.windowLeftMin} mnt`, 890, y + 68);
    y += 104;
  }
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("Terobos cepat, mesin panas.", 890, y + 2);
  ctx.fillText("Memutar aman, jendela menipis.", 890, y + 24);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("1.728 sortie dari kombinasi misi × route × abu.", 890, y + 46);
}

// Checklist misi + radio SAR bernama di bawah kanan.
function drawChecklistAndRadio(ctx, campaign) {
  drawPanel(ctx, 872, 452, 392, 148, `MISI: ${campaign.mission.name.toUpperCase()}`);
  ctx.font = "15px system-ui, sans-serif";
  campaign.checklist.forEach((item, i) => {
    ctx.fillStyle = item.done ? PALETTE.good : PALETTE.warn;
    ctx.fillText(item.done ? "✓" : "○", 890, 500 + i * 21);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(item.label, 914, 500 + i * 21);
  });
  ctx.fillStyle = "rgba(12,10,24,0.88)";
  roundRect(ctx, 230, 612, 1020, 56, 10); ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("RADIO SAR", 246, 636);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(campaign.radioLog[0], 246, 658);
  ctx.fillText(campaign.radioLog[1], 700, 636);
}

// HUD cover lengkap di atas dunia.
export function drawCoverHud(ctx, campaign) {
  drawCoverHeader(ctx, campaign);
  drawHeadingStrip(ctx, campaign.flight.headingDeg);
  drawInstrumentColumn(ctx, campaign);
  drawDecisionPanel(ctx, campaign);
  drawChecklistAndRadio(ctx, campaign);
  drawScaleFooter(ctx);
}

// HUD kokpit final approach: kerusakan fisik, downdraught, commit/go-around.
export function drawCockpitHud(ctx, campaign) {
  const f = campaign.flight;
  const drag = totalDragPct(f);
  const goAround = goAroundCost(f);
  const plan = activeFuelPlan(campaign);
  ctx.fillStyle = "rgba(12,10,24,0.85)";
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = "#ffe3ae";
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText("KOKPIT — FINAL APPROACH POS KALIURANG", 18, 34);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Downdraught −4,2 m/dtk · crosswind 18 kt · abu menyumbat filter, EGT terus naik selama approach.", 18, 54);
  drawHeadingStrip(ctx, f.headingDeg);
  // Panel kerusakan fisik kiri.
  drawPanel(ctx, 16, 126, 330, 300, "KERUSAKAN FISIK TERUKUR");
  drawGaugeBar(ctx, 32, 178, 298, "EGT MESIN", `${Math.round(f.egtC)}°C`, f.egtC / 760, PALETTE.bad);
  drawGaugeBar(ctx, 32, 220, 298, "FILTER TERSISA", `${Math.round(f.filterPct)}%`, f.filterPct / 100, PALETTE.cyan);
  drawGaugeBar(ctx, 32, 262, 298, "DAYA TERSEDIA", `${Math.round(f.powerPct)}%`, f.powerPct / 100, PALETTE.good);
  drawGaugeBar(ctx, 32, 304, 298, "DRAG TOTAL", `${drag.total}%`, drag.total / 30, PALETTE.warn);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15.5px system-ui, sans-serif";
  ctx.fillText(`Drag = dasar ${drag.base}% + damage ${drag.damageDrag}% + fault ${drag.faultDrag}% = ${drag.total}%`, 32, 352);
  ctx.fillText(`Damage ${f.damagePct}% · fault: filter jenuh, radiator kerak`, 32, 376);
  ctx.fillText(`Sink ${f.verticalSpeedMs.toFixed(1)} m/dtk · speed ${Math.round(f.speedKt)} kt · alt ${Math.round(f.altitudeM)} m`, 32, 400);
  // Panel keputusan kanan.
  drawPanel(ctx, 934, 126, 330, 300, "DECISION — COMMIT / GO-AROUND");
  ctx.fillStyle = PALETTE.good;
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText("[1] COMMIT mendarat sekarang", 950, 182);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15.5px system-ui, sans-serif";
  ctx.fillText("Ring 40 m di depan, sink −2,1 m/dtk,", 950, 206);
  ctx.fillText("crosswind 18 kt dari kiri, gear siap.", 950, 228);
  ctx.fillText(`Jendela korban tersisa ${Math.round(f.windowMin)} menit.`, 950, 250);
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText("[2] GO-AROUND putaran lagi", 950, 292);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15.5px system-ui, sans-serif";
  ctx.fillText(`Bahan bakar ${Math.round(f.fuelL)} − ${goAround.fuelCostL} = ${goAround.fuelAfterL} L`, 950, 316);
  ctx.fillText(`EGT ${Math.round(f.egtC)} + ${goAround.egtRiseC} = ${goAround.egtAfterC}°C`, 950, 338);
  ctx.fillText(`Jendela ${Math.round(f.windowMin)} − ${goAround.windowCostMin} = ${goAround.windowAfterMin} menit`, 950, 360);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`Fuel plan ${plan.outbound} + ${plan.goAroundReserve} + ${plan.returnReserve} = ${plan.needed} L`, 950, 392);
  ctx.fillText(`Margin tangki ${plan.margin} L di atas rencana.`, 950, 414);
  // Strip bawah: radio + kontrol.
  ctx.fillStyle = "rgba(12,10,24,0.88)";
  roundRect(ctx, 230, 612, 820, 56, 10); ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("RADIO SAR", 246, 636);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Pos Kaliurang: ring menyala, enam jiwa di tenda biru, angin dari kiri menguat.", 246, 658);
  drawScaleFooter(ctx);
}
