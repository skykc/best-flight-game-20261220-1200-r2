// render-hud.js — instrumen menyala, panel keputusan, dan strip skala.
// Gauge EGT, daya, filter, drag, bahan bakar, tape altitude/speed/heading,
// jam erupsi, checklist, radio SAR, dan forecast yang aritmetikanya tutup.

import { PALETTE, VIEW_W, VIEW_H } from "./render-world.js";
import { scaleStripText, formatId, frontDecisionChoices, activeFuelPlan, routeLegForecast, recorderTrace } from "./game-state.js";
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
  drawTape(ctx, 16, 150, "KETINGGIAN", f.altitudeM, "meter", 60);
  drawTape(ctx, 118, 150, "KECEPATAN", f.speedKt, "knot", 10);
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
  ctx.fillText(`KERUSAKAN ${f.damagePct}% · drag +${drag.damageDrag}%`, 30, 592);
}

// Panel keputusan kanan cover: dua pilihan dengan forecast tutup aritmetika.
// Menit total dan menit di dalam abu selalu disebut dua-duanya, supaya
// pengali laju EGT terbaca jelas: yang memanaskan mesin hanya menit di abu.
function drawDecisionPanel(ctx, campaign) {
  const [pierce, detour] = frontDecisionChoices(campaign);
  drawPanel(ctx, 872, 126, 392, 316, "DECISION — FRONT ABU DI DEPAN");
  let y = 178;
  for (const [choice, key, color] of [[pierce, "[1]", PALETTE.bad], [detour, "[2]", PALETTE.good]]) {
    ctx.fillStyle = color;
    ctx.font = "bold 17.5px system-ui, sans-serif";
    ctx.fillText(`${key} ${choice.label}`, 890, y);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(`${choice.totalMinutes} mnt total · ${choice.ashMinutes} mnt di dalam abu`, 890, y + 20);
    ctx.fillText(`EGT ${choice.egtStart} + ${choice.egtPerMin}°/mnt × ${choice.ashMinutes} mnt abu = ${choice.egtEnd}°C`, 890, y + 40);
    ctx.fillText(`Daya ${choice.powerStart}% − ${choice.powerLoss}% = ${choice.powerEnd}% · Filter ${choice.filterStart}% − ${choice.filterLoss}% = ${choice.filterEnd}%`, 890, y + 60);
    ctx.fillText(`Bahan bakar ${choice.fuelStart} − ${choice.fuelBurn} = ${choice.fuelEnd} L · jendela sisa ${choice.windowLeftMin} mnt`, 890, y + 80);
    y += 102;
  }
  drawRouteLegForecastStrip(ctx, campaign, 890, y - 6);
}

// Strip forecast per leg route terobos di kaki panel keputusan: angin,
// densitas abu, dan menit tiap leg; jumlah menit leg = total terobos.
function drawRouteLegForecastStrip(ctx, campaign, x, y) {
  const forecast = routeLegForecast(campaign);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = "bold 14px system-ui, sans-serif";
  const legMinutes = forecast.legs.map((leg) => leg.minutes).join(" + ");
  ctx.fillText(`FORECAST LEG TEROBOS · ${legMinutes} = ${forecast.totalMinutes} mnt`, x, y);
  ctx.font = "14px system-ui, sans-serif";
  forecast.legs.forEach((leg, i) => {
    const density = String(leg.ashDensity).replace(".", ",");
    ctx.fillStyle = i === 1 ? PALETTE.bad : PALETTE.ink;
    ctx.fillText(
      `${leg.name} ${leg.minutes} mnt · angin ${leg.windKt} kt · abu ${density} · ${leg.note}`,
      x, y + 20 + i * 19);
  });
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

// Grafik recorder dua garis: EGT memanjat menuju batas aman, filter
// menurun sejak lepas posko. Sumbu dan nilai ujung diberi label angka.
function drawRecorderEgtFilterGraph(ctx, campaign, x, y, w, h) {
  const trace = recorderTrace(campaign);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText("RECORDER SORTIE · EGT naik, filter turun", x, y);
  const plotX = x + 6, plotY = y + 12, plotW = w - 66, plotH = h - 34;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  roundRect(ctx, plotX, plotY, plotW, plotH, 8); ctx.fill();
  ctx.strokeStyle = "rgba(255,107,94,0.8)";
  ctx.setLineDash([6, 5]);
  const limitY = plotY + plotH - ((trace.egtLimitC - 570) / 150) * plotH;
  ctx.beginPath(); ctx.moveTo(plotX, limitY); ctx.lineTo(plotX + plotW, limitY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.bad;
  ctx.font = "12.5px system-ui, sans-serif";
  ctx.fillText(`batas EGT ${trace.egtLimitC}°C`, plotX + 8, limitY - 6);
  const drawLine = (valueOf, min, max, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    trace.points.forEach((point, i) => {
      const px = plotX + (point.minute / 8) * plotW;
      const py = plotY + plotH - ((valueOf(point) - min) / (max - min)) * plotH;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  };
  drawLine((p) => p.egtC, 570, 720, PALETTE.bad);
  drawLine((p) => p.filterPct, 40, 110, PALETTE.cyan);
  const last = trace.points[trace.points.length - 1];
  ctx.fillStyle = PALETTE.bad;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(`EGT ${trace.startEgt}→${last.egtC}°C`, plotX, y + h - 2);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`filter ${trace.startFilter}→${last.filterPct}%`, plotX + 132, y + h - 2);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "12.5px system-ui, sans-serif";
  ctx.fillText("menit 0→8", plotX + plotW - 58, plotY + plotH - 6);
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
  // Panel kerusakan fisik kiri: gauge, rincian drag terbungkus rapi di
  // dalam panel, dan grafik recorder EGT/filter sepanjang sortie.
  drawPanel(ctx, 16, 126, 356, 412, "KERUSAKAN FISIK TERUKUR");
  drawGaugeBar(ctx, 32, 176, 324, "EGT MESIN", `${Math.round(f.egtC)}°C`, f.egtC / 760, PALETTE.bad);
  drawGaugeBar(ctx, 32, 216, 324, "FILTER TERSISA", `${Math.round(f.filterPct)}%`, f.filterPct / 100, PALETTE.cyan);
  drawGaugeBar(ctx, 32, 256, 324, "DAYA TERSEDIA", `${Math.round(f.powerPct)}%`, f.powerPct / 100, PALETTE.good);
  drawGaugeBar(ctx, 32, 296, 324, "DRAG TOTAL", `${drag.total}%`, drag.total / 30, PALETTE.warn);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(`Drag = dasar ${drag.base}% + kerusakan ${drag.damageDrag}%`, 32, 340);
  ctx.fillText(`+ fault ${drag.faultDrag}% = ${drag.total}% · kerusakan ${f.damagePct}%`, 32, 362);
  ctx.fillText("Fault aktif: filter jenuh, radiator kerak.", 32, 384);
  ctx.fillText(`Turun ${String(f.verticalSpeedMs.toFixed(1)).replace(".", ",")} m/dtk · ${Math.round(f.speedKt)} kt · alt ${Math.round(f.altitudeM)} m`, 32, 406);
  drawRecorderEgtFilterGraph(ctx, campaign, 32, 424, 324, 96);
  // Panel keputusan kanan.
  drawPanel(ctx, 908, 126, 356, 412, "DECISION — COMMIT / GO-AROUND");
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
  ctx.font = "14.5px system-ui, sans-serif";
  ctx.fillText(`Rencana bahan bakar ${plan.outbound} + ${plan.goAroundReserve} + ${plan.returnReserve} = ${plan.needed} L`, 950, 392);
  ctx.fillText(`Margin tangki ${plan.margin} L di atas rencana.`, 950, 414);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = "bold 14.5px system-ui, sans-serif";
  ctx.fillText("FORECAST APPROACH · angin + abu per leg", 950, 448);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "14.5px system-ui, sans-serif";
  ctx.fillText("Leg ring 2 mnt · crosswind 18 kt · abu 0,20", 950, 472);
  ctx.fillText(`Commit: EGT ${Math.round(f.egtC)} + 5 = ${Math.round(f.egtC) + 5}°C saat sentuh ring`, 950, 496);
  ctx.fillText("Downdraught −4,2 m/dtk di atas jurang lahar.", 950, 520);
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
