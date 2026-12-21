// render-world.js — dunia senja lereng berapi dalam chase view berlapis.
// Langit, gunung berapi berlava, punggungan parallax, desa berlampu, front abu,
// ring target, dan pesawat besar digambar prosedural di canvas 1280x720.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Palet senja abu: langit tembaga, lereng ungu gelap, lava menyala.
export const PALETTE = {
  skyTop: "#2b2340", skyMid: "#7a3b4f", skyLow: "#e07a3f",
  ridgeFar: "#4a3358", ridgeMid: "#38264a", ridgeNear: "#241832",
  lava: "#ff7a1a", lavaHot: "#ffd23f", ash: "rgba(190,175,165,0.55)",
  panel: "rgba(16,18,32,0.88)", panelEdge: "#ffb35c", ink: "#f5ead9",
  dim: "#c9b8a3", good: "#7be495", warn: "#ffd23f", bad: "#ff6b5e", cyan: "#7fd8e8",
};

// Menggambar seluruh dunia di belakang HUD untuk layar terbang.
export function drawWorld(ctx, campaign, timeSec, variant) {
  drawSky(ctx);
  drawRidgeLayer(ctx, 500, PALETTE.ridgeFar, 22, 0.7);
  drawVolcanoConeWithLava(ctx, timeSec, variant);
  drawAshFront(ctx, timeSec);
  drawRidgeLayer(ctx, 586, PALETTE.ridgeMid, 26, 1.7);
  drawDashedEvacRouteToRing(ctx, timeSec, variant);
  drawTargetRingAndRunway(ctx, timeSec, variant);
  drawRidgeLayer(ctx, 664, PALETTE.ridgeNear, 20, 3.1);
  drawVillageAtVolcanoFoot(ctx);
  drawSarAircraft(ctx, campaign, timeSec, variant);
  drawWindStreaksAndAsh(ctx, timeSec);
}

// Langit gradien senja dengan matahari rendah di kiri gunung.
function drawSky(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.72, PALETTE.skyLow);
  grad.addColorStop(1, "#3a2030");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const sun = ctx.createRadialGradient(300, 330, 8, 300, 330, 190);
  sun.addColorStop(0, "rgba(255,214,140,0.95)");
  sun.addColorStop(0.25, "rgba(255,150,70,0.55)");
  sun.addColorStop(1, "rgba(255,120,60,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(60, 90, 480, 480);
  ctx.fillStyle = "#ffe3ae";
  ctx.beginPath(); ctx.arc(300, 330, 34, 0, Math.PI * 2); ctx.fill();
}

// Gunung berapi besar di tengah frame: kerucut lebar berlapis lereng abu
// yang siluetnya jelas melawan langit senja, kawah menyala di puncak,
// aliran lava menuruni lereng mengikuti bentuk kerucut, dan kepulan abu
// miring tertiup angin. Kerucut digambar terang di sisi matahari supaya
// bentuk gunung terbaca utuh bahkan di thumbnail kecil.
function drawVolcanoConeWithLava(ctx, timeSec, variant) {
  const peakX = 642, peakY = 112, baseY = 632;
  // Halo terang di belakang puncak agar siluet kerucut lepas dari langit.
  const halo = ctx.createRadialGradient(peakX, peakY + 60, 30, peakX, peakY + 60, 430);
  halo.addColorStop(0, "rgba(255,166,88,0.50)");
  halo.addColorStop(0.55, "rgba(255,122,60,0.18)");
  halo.addColorStop(1, "rgba(255,122,60,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(peakX - 450, 0, 900, 620);
  // Badan kerucut: lereng kiri kena cahaya senja, kanan lebih gelap.
  const cone = ctx.createLinearGradient(peakX - 430, baseY, peakX + 430, baseY);
  cone.addColorStop(0, "#8a4a52");
  cone.addColorStop(0.34, "#5d3049");
  cone.addColorStop(0.62, "#3c2140");
  cone.addColorStop(1, "#241430");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(peakX - 452, baseY);
  ctx.quadraticCurveTo(peakX - 196, 396, peakX - 74, peakY + 26);
  ctx.lineTo(peakX + 78, peakY + 26);
  ctx.quadraticCurveTo(peakX + 204, 404, peakX + 452, baseY);
  ctx.closePath(); ctx.fill();
  // Lapisan lereng abu bertingkat mengikuti kontur kerucut.
  const slopeBands = [
    [0.22, "rgba(255,190,140,0.12)"], [0.42, "rgba(20,12,30,0.18)"],
    [0.62, "rgba(255,170,120,0.08)"], [0.82, "rgba(16,10,26,0.22)"],
  ];
  for (const [t, color] of slopeBands) {
    const y = peakY + 40 + t * (baseY - peakY - 60);
    const half = 84 + t * 352;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(peakX - half, y + 34);
    ctx.quadraticCurveTo(peakX, y - 26, peakX + half, y + 34);
    ctx.lineTo(peakX + half - 26, y + 58);
    ctx.quadraticCurveTo(peakX, y + 6, peakX - half + 26, y + 58);
    ctx.closePath(); ctx.fill();
  }
  // Garis tepi kerucut menyala tipis: siluet gunung tidak tenggelam kabut.
  ctx.strokeStyle = "rgba(255,179,92,0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(peakX - 452, baseY);
  ctx.quadraticCurveTo(peakX - 196, 396, peakX - 74, peakY + 26);
  ctx.moveTo(peakX + 78, peakY + 26);
  ctx.quadraticCurveTo(peakX + 204, 404, peakX + 452, baseY);
  ctx.stroke();
  // Jurang lahar dingin menuruni lereng dari bibir kawah ke kaki.
  ctx.strokeStyle = "rgba(18,10,26,0.60)";
  ctx.lineWidth = 8;
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(peakX + i * 22, peakY + 46);
    ctx.quadraticCurveTo(peakX + i * 66, 360, peakX + i * 104, baseY - 10);
    ctx.stroke();
  }
  // Garis cahaya di punggungan antar-jurang.
  ctx.strokeStyle = "rgba(255,205,160,0.28)";
  ctx.lineWidth = 3;
  for (let i = -4; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(peakX + i * 22 + 12, peakY + 52);
    ctx.quadraticCurveTo(peakX + i * 66 + 34, 360, peakX + i * 104 + 52, baseY - 14);
    ctx.stroke();
  }
  // Bibir kawah: cincin batuan gelap dengan lava menyala di dalamnya,
  // menempel di puncak kerucut, bukan elips melayang.
  ctx.fillStyle = "#2a1626";
  ctx.beginPath(); ctx.ellipse(peakX, peakY + 24, 92, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,179,92,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(peakX, peakY + 24, 92, 30, 0, 0, Math.PI * 2); ctx.stroke();
  const crater = ctx.createRadialGradient(peakX, peakY + 22, 4, peakX, peakY + 22, 80);
  crater.addColorStop(0, "#fff3b0");
  crater.addColorStop(0.45, PALETTE.lavaHot);
  crater.addColorStop(0.8, PALETTE.lava);
  crater.addColorStop(1, "rgba(200,60,16,0.9)");
  ctx.fillStyle = crater;
  ctx.beginPath(); ctx.ellipse(peakX, peakY + 23, 78, 23, 0, 0, Math.PI * 2); ctx.fill();
  // Aliran lava menuruni lereng mengikuti bentuk kerucut sampai kaki:
  // sungai utama kiri, cabang tengah, dan cabang kanan lebih pendek.
  ctx.lineCap = "round";
  const lavaFlows = [
    { from: -44, bend: -150, foot: -268, width: 17 },
    { from: -8, bend: -52, foot: -96, width: 11 },
    { from: 46, bend: 138, foot: 238, width: 13 },
    { from: 18, bend: 66, foot: 118, width: 7 },
  ];
  for (const flow of lavaFlows) {
    for (const [width, color] of [
      [flow.width, "rgba(255,90,20,0.80)"],
      [flow.width * 0.55, PALETTE.lava],
      [flow.width * 0.26, PALETTE.lavaHot],
    ]) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(peakX + flow.from, peakY + 40);
      ctx.bezierCurveTo(
        peakX + flow.bend * 0.5, 268,
        peakX + flow.bend * 1.18, 420,
        peakX + flow.foot, baseY - 6);
      ctx.stroke();
    }
    // Genangan lava menyala di kaki aliran.
    ctx.fillStyle = "rgba(255,122,26,0.85)";
    ctx.beginPath();
    ctx.ellipse(peakX + flow.foot, baseY - 4, flow.width * 1.7, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kepulan abu dari kawah: gumpalan naik lalu miring tertiup angin barat,
  // cukup tembus pandang supaya kerucut di bawahnya tetap terbaca.
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    const cx = peakX + 6 - t * 380 + Math.sin(timeSec * 0.4 + i) * 10;
    const cy = peakY - 6 - t * 74 + Math.cos(i * 1.7) * 11;
    const r = 22 + t * 74;
    ctx.fillStyle = `rgba(186,168,162,${0.40 - t * 0.22})`;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(245,234,217,0.92)";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("← KOLOM ABU DARI KAWAH", variant === "cockpit" ? 392 : 232, peakY + 40);
  // Bara beterbangan di atas kawah.
  ctx.fillStyle = PALETTE.lavaHot;
  for (let i = 0; i < 22; i++) {
    const bx = peakX + Math.sin(i * 12.9 + timeSec * 0.9) * 58;
    const by = peakY - ((i * 37 + timeSec * 26) % 110);
    ctx.fillRect(bx, by, 3, 3);
  }
}

// Lapisan punggungan parallax dengan siluet pohon pinus.
function drawRidgeLayer(ctx, baseY, color, amp, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY + Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
}

// Front abu: dinding kabut kelabu melintang di depan pesawat, sengaja
// tipis di tengah supaya siluet kerucut dan lava tetap terlihat tembus.
function drawAshFront(ctx, timeSec) {
  for (let i = 0; i < 26; i++) {
    const cx = 300 + i * 30 + Math.sin(timeSec * 0.6 + i * 1.3) * 14;
    const cy = 318 + Math.sin(i * 2.1) * 54;
    const r = 46 + (i % 5) * 14;
    ctx.fillStyle = `rgba(205,190,178,${0.05 + (i % 4) * 0.018})`;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(245,234,217,0.95)";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("FRONT ABU BARAT SENJA · densitas 0,75", 238, 238);
}

// Desa dan lampu pos di kaki gunung: rumah beratap dengan jendela menyala
// bergerombol di dua sisi ring evakuasi, bukan titik acak di kabut.
function drawVillageAtVolcanoFoot(ctx) {
  const clusters = [
    { x: 268, y: 586, count: 9 }, { x: 872, y: 578, count: 8 },
    { x: 392, y: 622, count: 7 }, { x: 1010, y: 618, count: 7 },
  ];
  for (const cluster of clusters) {
    for (let i = 0; i < cluster.count; i++) {
      const hx = cluster.x + (i % 5) * 34 + ((i * 13) % 9);
      const hy = cluster.y + Math.floor(i / 5) * 30;
      ctx.fillStyle = "#1d1428";
      ctx.fillRect(hx, hy, 24, 16);
      ctx.fillStyle = "#3a2030";
      ctx.beginPath();
      ctx.moveTo(hx - 3, hy); ctx.lineTo(hx + 12, hy - 11); ctx.lineTo(hx + 27, hy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd98a";
      ctx.fillRect(hx + 5, hy + 6, 5, 6);
      ctx.fillRect(hx + 15, hy + 6, 5, 6);
    }
  }
  ctx.fillStyle = "rgba(245,234,217,0.9)";
  ctx.font = "bold 13.5px system-ui, sans-serif";
  ctx.fillText("DESA KAKI LERENG", 24, 642);
  ctx.fillText("lampu pos menyala", 24, 660);
}

// Jalur route evakuasi putus-putus dari pesawat menuju ring target,
// dengan penanda leg dan arah angin di sepanjang koridor.
function drawDashedEvacRouteToRing(ctx, timeSec, variant) {
  const ringX = variant === "cockpit" ? 640 : 716;
  const ringY = variant === "cockpit" ? 430 : 470;
  ctx.strokeStyle = "rgba(127,216,232,0.95)";
  ctx.lineWidth = 3.5;
  ctx.setLineDash([13, 11]);
  ctx.lineDashOffset = -timeSec * 26;
  ctx.beginPath();
  ctx.moveTo(238, 612);
  ctx.bezierCurveTo(380, 520, 520, 560, ringX - 70, ringY + 18);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.cyan;
  for (const [x, y] of [[238, 612], [420, 548], [ringX - 70, ringY + 18]]) {
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = "bold 13.5px system-ui, sans-serif";
  if (variant === "cockpit") ctx.fillText("ROUTE EVAKUASI → RING", 396, 566);
  else ctx.fillText("ROUTE EVAKUASI → RING", 232, 554);
}

// Ring target evakuasi berdenyut + strip runway perspektif di depan pesawat.
function drawTargetRingAndRunway(ctx, timeSec, variant) {
  const cx = variant === "cockpit" ? 640 : 716;
  const cy = variant === "cockpit" ? 430 : 470;
  // Runway strip menuju ring.
  ctx.fillStyle = "rgba(24,20,34,0.92)";
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 6); ctx.lineTo(cx + 26, cy + 6);
  ctx.lineTo(cx + 150, VIEW_H - 58); ctx.lineTo(cx - 150, VIEW_H - 58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffe3ae"; ctx.lineWidth = 3;
  ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, VIEW_H - 66); ctx.stroke();
  ctx.setLineDash([]);
  // Lampu tepi runway.
  ctx.fillStyle = PALETTE.lavaHot;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const y = cy + 16 + t * (VIEW_H - 84 - cy);
    const half = 30 + t * 118;
    ctx.beginPath(); ctx.arc(cx - half, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + half, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Ring target berdenyut.
  const pulse = 1 + Math.sin(timeSec * 3.2) * 0.06;
  for (const [r, color, width] of [[64, PALETTE.good, 6], [46, "#eaffea", 3]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * pulse, r * 0.42 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#eaffea";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("RING EVAKUASI · POS KALIURANG", cx, cy - 56);
  ctx.textAlign = "left";
}

// Pesawat SAR besar chase view dari belakang-tiga-perempat: badan, sayap,
// ekor, baling-baling berputar, lampu navigasi, dan corak SAR oranye-putih.
function drawSarAircraft(ctx, campaign, timeSec, variant) {
  const bank = campaign.flight.bankDeg;
  const cx = variant === "cockpit" ? 640 : 470;
  const cy = variant === "cockpit" ? 560 : 430;
  const s = variant === "cockpit" ? 0.62 : 1.0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((bank * Math.PI) / 180 + Math.sin(timeSec * 1.7) * 0.012);
  ctx.scale(s, s);
  // Bayangan lembut di bawah.
  ctx.fillStyle = "rgba(10,6,16,0.35)";
  ctx.beginPath(); ctx.ellipse(6, 96, 210, 22, 0, 0, Math.PI * 2); ctx.fill();
  // Sayap utama menyapu.
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, "#d8dde6"); wingGrad.addColorStop(0.5, "#f4f6fa"); wingGrad.addColorStop(1, "#c3cad6");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-268, 34); ctx.lineTo(-58, -6); ctx.lineTo(58, -6); ctx.lineTo(268, 34);
  ctx.lineTo(248, 58); ctx.lineTo(52, 30); ctx.lineTo(-52, 30); ctx.lineTo(-248, 58);
  ctx.closePath(); ctx.fill();
  // Ujung sayap oranye SAR + lampu navigasi.
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath(); ctx.moveTo(-268, 34); ctx.lineTo(-216, 24); ctx.lineTo(-208, 50); ctx.lineTo(-248, 58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(268, 34); ctx.lineTo(216, 24); ctx.lineTo(208, 50); ctx.lineTo(248, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff4444"; ctx.beginPath(); ctx.arc(-262, 40, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#44ff88"; ctx.beginPath(); ctx.arc(262, 40, 6, 0, Math.PI * 2); ctx.fill();
  // Badan pesawat: hidung menjauh, ekor dekat kamera.
  const bodyGrad = ctx.createLinearGradient(-46, 0, 46, 0);
  bodyGrad.addColorStop(0, "#b9c1cf"); bodyGrad.addColorStop(0.45, "#ffffff"); bodyGrad.addColorStop(1, "#aab3c2");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(34, -96, 44, -40, 42, 26);
  ctx.bezierCurveTo(40, 74, 24, 102, 0, 106);
  ctx.bezierCurveTo(-24, 102, -40, 74, -42, 26);
  ctx.bezierCurveTo(-44, -40, -34, -96, 0, -118);
  ctx.closePath(); ctx.fill();
  // Corak oranye SAR di badan + tulisan.
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath();
  ctx.moveTo(-42, 8); ctx.lineTo(42, 8); ctx.lineTo(40, 34); ctx.lineTo(-40, 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#241832";
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SAR", -188, 40);
  ctx.fillText("SAR", 188, 40);
  ctx.textAlign = "left";
  // Kokpit kaca.
  const glass = ctx.createLinearGradient(-24, -104, 24, -58);
  glass.addColorStop(0, "#9fd8e8"); glass.addColorStop(1, "#2c4a66");
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -80, 25, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath(); ctx.ellipse(-9, -90, 8, 13, -0.5, 0, Math.PI * 2); ctx.fill();
  // Ekor vertikal + horizontal.
  ctx.fillStyle = "#eef1f6";
  ctx.beginPath();
  ctx.moveTo(-7, 62); ctx.lineTo(0, 6); ctx.lineTo(9, 62); ctx.lineTo(4, 104); ctx.lineTo(-4, 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath(); ctx.moveTo(-4, 30); ctx.lineTo(0, 8); ctx.lineTo(5, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d8dde6";
  ctx.beginPath();
  ctx.moveTo(-104, 92); ctx.lineTo(-26, 74); ctx.lineTo(26, 74); ctx.lineTo(104, 92);
  ctx.lineTo(94, 108); ctx.lineTo(-94, 108); ctx.closePath(); ctx.fill();
  // Mesin sayap + baling-baling berputar (cakram tembus pandang).
  for (const ex of [-128, 128]) {
    ctx.fillStyle = "#8f99ab";
    ctx.beginPath(); ctx.ellipse(ex, 16, 17, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(220,228,240,0.30)";
    ctx.beginPath(); ctx.ellipse(ex, -8, 52, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(240,246,255,0.55)"; ctx.lineWidth = 3;
    const a = timeSec * 22 + ex;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(a) * 50, -8 + Math.sin(a) * 11);
    ctx.lineTo(ex - Math.cos(a) * 50, -8 - Math.sin(a) * 11);
    ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(ex, -8, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Abu menempel di leading edge: bintik kelabu.
  ctx.fillStyle = "rgba(150,138,130,0.8)";
  for (let i = 0; i < 26; i++) {
    const x = -240 + i * 19;
    ctx.fillRect(x, 26 + Math.abs(i - 13) * 0.7, 5, 3);
  }
  ctx.restore();
}

// Streak angin dan partikel abu melintasi frame: garis mendatar tipis
// menunjukkan arah tiupan front, bintik abu menunjukkan densitasnya.
function drawWindStreaksAndAsh(ctx, timeSec) {
  ctx.strokeStyle = "rgba(245,234,217,0.34)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 211 + timeSec * (90 + (i % 4) * 26)) % (VIEW_W + 160)) - 80;
    const y = 120 + ((i * 67) % 420);
    const len = 34 + (i % 4) * 16;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - 4); ctx.stroke();
  }
  ctx.fillStyle = "rgba(232,220,205,0.75)";
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149 + timeSec * (30 + (i % 5) * 9)) % (VIEW_W + 40)) - 20;
    const y = (i * 83 + Math.sin(timeSec + i) * 16) % VIEW_H;
    ctx.fillRect(x, y, i % 4 === 0 ? 4 : 2, 2);
  }
}
