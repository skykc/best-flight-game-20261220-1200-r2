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
  drawVolcano(ctx, timeSec);
  drawRidgeLayer(ctx, 430, PALETTE.ridgeFar, 26, 0.7);
  drawAshFront(ctx, timeSec);
  drawRidgeLayer(ctx, 520, PALETTE.ridgeMid, 40, 1.7);
  drawVillageLights(ctx);
  drawTargetRingAndRunway(ctx, timeSec, variant);
  drawRidgeLayer(ctx, 640, PALETTE.ridgeNear, 34, 3.1);
  drawSarAircraft(ctx, campaign, timeSec, variant);
  drawAshParticles(ctx, timeSec);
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

// Gunung berapi besar kanan-tengah: kerucut, kawah menyala, sungai lava,
// dan kolom abu miring tertiup angin ke barat.
function drawVolcano(ctx, timeSec) {
  const peakX = 768, peakY = 150, baseY = 560;
  const cone = ctx.createLinearGradient(peakX - 330, baseY, peakX + 330, baseY);
  cone.addColorStop(0, "#4a2c44");
  cone.addColorStop(0.5, "#2e1c38");
  cone.addColorStop(1, "#1e1229");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(peakX - 360, baseY);
  ctx.quadraticCurveTo(peakX - 150, 300, peakX - 52, peakY + 18);
  ctx.lineTo(peakX + 58, peakY + 18);
  ctx.quadraticCurveTo(peakX + 170, 310, peakX + 370, baseY);
  ctx.closePath(); ctx.fill();
  // Garis lereng / jurang lahar dingin.
  ctx.strokeStyle = "rgba(20,12,28,0.55)";
  ctx.lineWidth = 7;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(peakX + i * 26, peakY + 40);
    ctx.quadraticCurveTo(peakX + i * 74, 360, peakX + i * 112, baseY - 8);
    ctx.stroke();
  }
  // Kawah menyala.
  const crater = ctx.createRadialGradient(peakX, peakY + 16, 4, peakX, peakY + 16, 74);
  crater.addColorStop(0, "#fff3b0");
  crater.addColorStop(0.4, PALETTE.lavaHot);
  crater.addColorStop(0.75, PALETTE.lava);
  crater.addColorStop(1, "rgba(255,80,20,0)");
  ctx.fillStyle = crater;
  ctx.beginPath(); ctx.ellipse(peakX, peakY + 18, 76, 26, 0, 0, Math.PI * 2); ctx.fill();
  // Sungai lava menuruni lereng kiri menuju lembah.
  ctx.lineCap = "round";
  for (const [width, color] of [[15, "rgba(255,90,20,0.85)"], [7, PALETTE.lava], [3, PALETTE.lavaHot]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(peakX - 30, peakY + 34);
    ctx.bezierCurveTo(peakX - 110, 280, peakX - 70, 360, peakX - 150, 450);
    ctx.bezierCurveTo(peakX - 205, 510, peakX - 170, 540, peakX - 215, baseY);
    ctx.stroke();
  }
  // Cabang lava kanan lebih pendek.
  ctx.strokeStyle = PALETTE.lava; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(peakX + 38, peakY + 36);
  ctx.bezierCurveTo(peakX + 110, 260, peakX + 86, 340, peakX + 150, 430);
  ctx.stroke();
  // Kolom abu miring dari kawah ke barat laut.
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const cx = peakX - t * 430 + Math.sin(timeSec * 0.4 + i) * 9;
    const cy = peakY - 8 - t * 96 + Math.cos(i * 1.7) * 12;
    const r = 26 + t * 86;
    ctx.fillStyle = `rgba(168,152,150,${0.34 - t * 0.16})`;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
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

// Front abu: dinding kabut kelabu melintang di depan pesawat.
function drawAshFront(ctx, timeSec) {
  for (let i = 0; i < 30; i++) {
    const cx = 430 + i * 26 + Math.sin(timeSec * 0.6 + i * 1.3) * 14;
    const cy = 300 + Math.sin(i * 2.1) * 62;
    const r = 58 + (i % 5) * 17;
    ctx.fillStyle = `rgba(196,180,168,${0.09 + (i % 4) * 0.03})`;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(245,234,217,0.85)";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("FRONT ABU BARAT SENJA · densitas 0,75", 560, 218);
}

// Lampu desa dan pos di lereng bawah.
function drawVillageLights(ctx) {
  ctx.fillStyle = "#ffd98a";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW_W;
    const y = 545 + ((i * 89) % 120);
    ctx.globalAlpha = 0.35 + (i % 5) * 0.13;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;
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

// Partikel abu melayang melintasi frame.
function drawAshParticles(ctx, timeSec) {
  ctx.fillStyle = "rgba(232,220,205,0.75)";
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149 + timeSec * (30 + (i % 5) * 9)) % (VIEW_W + 40)) - 20;
    const y = (i * 83 + Math.sin(timeSec + i) * 16) % VIEW_H;
    ctx.fillRect(x, y, i % 4 === 0 ? 4 : 2, 2);
  }
}
