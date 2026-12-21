// screens-codex-hangar.js — layar codex kampanye dan hangar fix-vs-borrow.
// Codex membuktikan kedalaman: jenis misi, fault, medal, peta pos dan route.
// Hangar adalah keputusan berbiaya: perbaiki sendiri vs pinjam part posko lain.

import { PALETTE, VIEW_W, VIEW_H } from "./render-world.js";
import { drawPanel, drawGaugeBar, drawScaleFooter } from "./render-hud.js";
import { MISSION_TYPES, AIRCRAFT, ASH_FRONTS, CAREER_RANKS } from "./data-missions.js";
import { POSTS, allDirectedRoutes } from "./data-posts-routes.js";
import { FAULTS, REFITS, BORROWABLE_PARTS } from "./data-faults-refits.js";
import { campaignScale, formatId, currentRank, unlockedFeats, hangarChoices } from "./game-state.js";
import { borrowedPartEffect, totalDragPct } from "./physics-ash-engine.js";

// Latar layar menu: lereng senja sederhana agar panel terbaca.
function drawMenuBackdrop(ctx, title, subtitle) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#241a3d");
  grad.addColorStop(0.6, "#5c2f47");
  grad.addColorStop(1, "#1c1226");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "rgba(255,122,26,0.20)";
  ctx.beginPath(); ctx.arc(1130, 96, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe3ae";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(title, 24, 44);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16.5px system-ui, sans-serif";
  ctx.fillText(subtitle, 24, 70);
}

// Layar codex: jenis misi berangka, fault, peta jaringan pos, medal, karier.
export function drawCodexScreen(ctx, campaign) {
  const scale = campaignScale();
  drawMenuBackdrop(ctx, "CODEX KAMPANYE SAR",
    `Abu menyumbat filter, mesin memanas — ${formatId(scale.sorties)} sortie terhitung dari kombinasi misi × route evakuasi × kondisi abu.`);
  // Kolom jenis misi.
  drawPanel(ctx, 16, 88, 404, 452, `${scale.missionTypes} JENIS MISI SAR · beban / jendela / risiko`);
  ctx.font = "15px system-ui, sans-serif";
  MISSION_TYPES.forEach((type, i) => {
    const y = 140 + i * 33;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(type.name, 32, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = "right";
    ctx.fillText(`${type.loadKg} kg · ${type.windowMin} mnt · risiko ${Math.round(type.risk * 100)}%`, 404, y);
    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.warn;
    ctx.font = "13px system-ui, sans-serif";
    ctx.fillText(`medal ${type.medal} · hadiah ${type.reward}`, 32, y + 16);
    ctx.font = "15px system-ui, sans-serif";
  });
  // Kolom fault.
  drawPanel(ctx, 436, 88, 404, 452, `${scale.faults} FAULT BERNAMA · efek fisik terukur`);
  ctx.font = "13px system-ui, sans-serif";
  FAULTS.forEach((fault, i) => {
    const col = Math.floor(i / 21);
    const row = i % 21;
    const x = 450 + col * 202;
    const y = 130 + row * 18.6;
    ctx.fillStyle = campaign.activeFaultIds.includes(fault.id) ? PALETTE.bad : PALETTE.ink;
    ctx.fillText(fault.name.slice(0, 18), x, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.textAlign = "right";
    ctx.fillText(`${fault.powerPct}%/+${fault.dragPct}%`, x + 196, y);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText("Fault merah = aktif di pesawatmu sekarang.", 450, 526);
  // Kolom peta pos + route.
  drawPanel(ctx, 856, 88, 408, 452, `PETA ${POSTS.length} POS · ${scale.routes} ROUTE BERARAH`);
  drawPostMap(ctx, 876, 118, 368, 250);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15px system-ui, sans-serif";
  const routes = allDirectedRoutes();
  const longest = routes.reduce((a, b) => (b.distanceKm > a.distanceKm ? b : a));
  ctx.fillText(`Route terpanjang ${longest.distanceKm} km ke ${longest.to}`, 876, 398);
  ctx.fillText(`Front abu aktif: ${ASH_FRONTS[0].name}, densitas ${String(ASH_FRONTS[0].density).replace(".", ",")}`, 876, 422);
  ctx.fillText(`Armada SAR: ${AIRCRAFT[2].name} + ${AIRCRAFT[7].name}…`, 876, 446);
  const rank = currentRank(campaign);
  ctx.fillStyle = PALETTE.good;
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`Karier: ${rank.name} · ${campaign.sortiesFlown} sortie · ${campaign.soulsSaved} jiwa · ${campaign.medalsEarned} medal`, 876, 476);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`Jenjang berikut: ${CAREER_RANKS[3].name} (${CAREER_RANKS[3].sorties} sortie, ${CAREER_RANKS[3].souls} jiwa)`, 876, 500);
  ctx.fillText(`Feat terbuka ${unlockedFeats(campaign).length}: ${unlockedFeats(campaign)[0]}`, 876, 522);
  // Strip bawah: refit + keputusan.
  drawPanel(ctx, 16, 552, 1248, 116, `DECISION — REFIT HANGAR ${campaign.flight.refitsOwned}/${scale.refits} TERPASANG`);
  const cats = [...new Set(REFITS.map((r) => r.category))];
  ctx.font = "15.5px system-ui, sans-serif";
  cats.forEach((cat, i) => {
    const x = 32 + (i % 4) * 312;
    const y = 606 + Math.floor(i / 4) * 30;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${cat} · 6 tingkat · tradeoff`, x, y);
  });
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("Pilih refit berikutnya di hangar [H] — filter dan pendingin melawan EGT abu.", 32, 660);
  drawScaleFooter(ctx);
}

// Peta jaringan pos: garis route tipis, titik pos, posko induk menyala.
function drawPostMap(ctx, x, y, w, h) {
  const routes = allDirectedRoutes();
  const px = (post) => x + ((post.x + 18) / 38) * w;
  const py = (post) => y + h - ((post.y + 2) / 25) * h;
  ctx.strokeStyle = "rgba(127,216,232,0.20)";
  ctx.lineWidth = 1;
  for (const route of routes) {
    ctx.beginPath();
    ctx.moveTo(px(POSTS[route.fromIndex]), py(POSTS[route.fromIndex]));
    ctx.lineTo(px(POSTS[route.toIndex]), py(POSTS[route.toIndex]));
    ctx.stroke();
  }
  // Gunung berapi di tengah atas peta.
  ctx.fillStyle = PALETTE.lava;
  ctx.beginPath(); ctx.arc(px({ x: 0 }), py({ y: 23 }), 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("KAWAH", px({ x: 0 }) + 14, py({ y: 23 }) + 4);
  POSTS.forEach((post, i) => {
    ctx.fillStyle = i === 0 ? PALETTE.warn : PALETTE.good;
    ctx.beginPath(); ctx.arc(px(post), py(post), i === 0 ? 7 : 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.dim;
    ctx.font = "11.5px system-ui, sans-serif";
    const label = post.name.replace("Pos ", "").replace("Dusun ", "");
    if (post.x > 9) { ctx.textAlign = "right"; ctx.fillText(label, px(post) - 8, py(post) + 4); ctx.textAlign = "left"; }
    else ctx.fillText(label, px(post) + 8, py(post) + 4);
  });
}

// Layar hangar: fix-vs-borrow berbiaya + ledger kampanye/recorder.
export function drawHangarScreen(ctx, campaign) {
  const scale = campaignScale();
  const choices = hangarChoices(campaign);
  const effect = borrowedPartEffect(campaign.flight, choices.borrow.part);
  const drag = totalDragPct(campaign.flight);
  drawMenuBackdrop(ctx, "HANGAR POSKO INDUK SENJA",
    `Fault aktif: ${choices.fault.name} (daya ${choices.fault.powerPct}%, drag +${choices.fault.dragPct}%, panas +${choices.fault.heatPerMin}°C/mnt) — abu menyumbat filter, mesin memanas.`);
  // Pilihan perbaiki sendiri.
  drawPanel(ctx, 16, 92, 404, 330, "[1] PERBAIKI SENDIRI");
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "17px system-ui, sans-serif";
  ctx.fillText(`Part: ${choices.fault.swapPart} baru`, 34, 150);
  ctx.fillText(`Biaya dana ${choices.fixOwn.cost} · waktu ${choices.fixOwn.hours} jam`, 34, 182);
  ctx.fillText(`Dana ${formatId(campaign.funds)} − ${choices.fixOwn.cost} = ${formatId(choices.fixOwn.fundsAfter)}`, 34, 214);
  ctx.fillText("EGT kembali 585°C jelajah, filter 100%,", 34, 246);
  ctx.fillText("tanpa risiko fault turunan.", 34, 270);
  ctx.fillStyle = PALETTE.warn;
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText("Harga: jendela evakuasi hari ini lewat,", 34, 312);
  ctx.fillText("sortie berikutnya besok pagi.", 34, 336);
  drawGaugeBar(ctx, 34, 368, 368, "FILTER SESUDAH PERBAIKAN", "100%", 1, PALETTE.good);
  // Pilihan pinjam part.
  drawPanel(ctx, 436, 92, 404, 330, "[2] PINJAM PART POSKO LAIN — GRATIS");
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "17px system-ui, sans-serif";
  ctx.fillText(choices.borrow.part.name, 454, 150);
  ctx.fillText(`EGT ${effect.egtBefore} + ${choices.borrow.part.egtDeltaC} = ${effect.egtAfter}°C`, 454, 182);
  ctx.fillText(`Drag ${effect.dragBefore}% + ${choices.borrow.part.dragDeltaPct}% = ${effect.dragAfter}%`, 454, 214);
  ctx.fillText(`Berat ${formatId(effect.weightBeforeKg)} + ${choices.borrow.part.weightDeltaKg} = ${formatId(effect.weightAfterKg)} kg`, 454, 246);
  ctx.fillStyle = PALETTE.bad;
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`Risiko fault turunan ${effect.riskPct}% per sortie`, 454, 282);
  ctx.fillStyle = PALETTE.good;
  ctx.fillText("Terbang lagi dalam 20 menit, jendela selamat.", 454, 312);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = "14.5px system-ui, sans-serif";
  ctx.fillText(`Lainnya: ${BORROWABLE_PARTS.slice(1, 3).map((p) => p.fromAircraft).join(", ")}…`, 454, 344);
  drawGaugeBar(ctx, 454, 368, 368, "DRAG DENGAN PART PINJAMAN", `${effect.dragAfter}%`, effect.dragAfter / 30, PALETTE.warn);
  // Ledger kampanye kanan.
  drawPanel(ctx, 856, 92, 408, 330, "LEDGER KAMPANYE · RECORDER");
  ctx.font = "15.5px system-ui, sans-serif";
  let y = 150;
  for (const entry of campaign.ledger) {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(entry.sortie, 874, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`${entry.result} · skor ${entry.score} · EGT puncak ${entry.egtPeakC}°C`, 874, y + 21);
    y += 52;
  }
  const ledgerScore = campaign.ledger.reduce((sum, e) => sum + e.score, 0);
  ctx.fillStyle = PALETTE.good;
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText(`Total ledger ${formatId(ledgerScore)} · dana ${formatId(campaign.funds)}`, 874, y + 6);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "15.5px system-ui, sans-serif";
  ctx.fillText(`${campaign.sortiesFlown} sortie · ${campaign.soulsSaved} jiwa · ${campaign.medalsEarned} medal`, 874, y + 34);
  ctx.fillText(`Drag pesawat kini ${drag.total}% · refit ${campaign.flight.refitsOwned}/${scale.refits}`, 874, y + 60);
  // Strip bawah katalog refit.
  drawPanel(ctx, 16, 438, 1248, 230, `KATALOG REFIT ${scale.refits} · delapan kategori, efek gauge dan tradeoff nyata`);
  const cats = [...new Set(REFITS.map((r) => r.category))];
  cats.forEach((cat, i) => {
    const items = REFITS.filter((r) => r.category === cat);
    const top = items[items.length - 1];
    const x = 32 + (i % 4) * 312;
    const y2 = 500 + Math.floor(i / 4) * 76;
    ctx.fillStyle = PALETTE.warn;
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(cat, x, y2);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "14.5px system-ui, sans-serif";
    ctx.fillText(`teratas Agung: efek ${top.effect} · biaya ${top.cost}`, x, y2 + 22);
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`tradeoff ${top.tradeoff} · berat +${top.weightKg} kg`, x, y2 + 42);
  });
  drawScaleFooter(ctx);
}
