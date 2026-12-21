// main.js — loop game, input keyboard/mouse, dan mode screenshot.
// Layar: cover (terbang + keputusan front), cockpit (final approach),
// codex (kedalaman kampanye), hangar (fix-vs-borrow). Query ?shot= memilih
// layar yang sama untuk screenshot render asli dari kode game sendiri.

import { createCampaign, frontDecisionChoices, payloadChoiceOptions } from "./game-state.js";
import { CORE_MISSIONS, MISSION_TYPES } from "./data-missions.js";
import { stepFlight, ashDensityAt, judgeLanding, goAroundCost } from "./flight-model.js";
import { drawWorld } from "./render-world.js";
import { drawCoverHud, drawCockpitHud } from "./render-hud.js";
import { drawCodexScreen, drawHangarScreen } from "./screens-codex-hangar.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const campaign = createCampaign();
const keys = new Set();
let lastTimestamp = performance.now();
let startTime = performance.now();

// Mode screenshot: ?shot=cover|cockpit|codex|hangar membuka layar itu langsung.
const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam && ["cover", "cockpit", "codex", "hangar"].includes(shotParam)) {
  campaign.screen = shotParam;
  campaign.paused = true;
  if (shotParam === "cockpit") {
    campaign.flight.verticalSpeedMs = -2.1;
    campaign.flight.altitudeM = 1380;
    campaign.flight.speedKt = 96;
  }
  document.body.classList.add("shot");
}

// Input keyboard: throttle, pitch, belok, keputusan, ganti layar.
addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  handleCommandKey(event.key.toLowerCase());
});
addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

// Mouse: klik kiri/kanan panel keputusan memilih pilihan pertama/kedua;
// gerak mouse dengan tombol ditekan membelokkan pesawat.
let mouseSteer = 0;
canvas.addEventListener("pointerdown", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  if (campaign.screen === "cover" || campaign.screen === "cockpit" || campaign.screen === "hangar") {
    chooseDecision(x < canvas.width / 2 ? 1 : 2);
  }
});
canvas.addEventListener("pointermove", (event) => {
  if (event.buttons > 0) mouseSteer = (event.movementX || 0) * 0.02;
});

// Tombol perintah satu ketuk di luar kontrol terbang kontinu.
function handleCommandKey(key) {
  if (key === "c") campaign.screen = "codex";
  else if (key === "h") campaign.screen = "hangar";
  else if (key === "f") campaign.screen = "cover";
  else if (key === "k") campaign.screen = "cockpit";
  else if (key === " ") campaign.paused = !campaign.paused;
  else if (key === "1" || key === "2") chooseDecision(Number(key));
  else if ((key === "3" || key === "4") && campaign.screen === "hangar") choosePayload(Number(key) - 3);
  else if (key === "b") dropLoad();
  else if (key === "g") goAround();
}

// Keputusan berbiaya sesuai layar aktif; akibatnya masuk ke keadaan nyata.
function chooseDecision(which) {
  const f = campaign.flight;
  if (campaign.screen === "cover") {
    const choice = frontDecisionChoices(campaign)[which - 1];
    f.egtC = choice.egtEnd;
    f.powerPct = choice.powerEnd;
    f.filterPct = choice.filterEnd;
    f.fuelL = choice.fuelEnd;
    f.windowMin = choice.windowLeftMin;
    campaign.checklist[3].done = true;
    campaign.message = `${choice.label}: EGT ${choice.egtEnd}°C, daya ${choice.powerEnd}%, jendela sisa ${choice.windowLeftMin} menit.`;
    campaign.screen = "cockpit";
  } else if (campaign.screen === "cockpit") {
    if (which === 1) {
      const landing = judgeLanding(f, 18, 40);
      f.score += landing.total;
      campaign.soulsSaved += campaign.mission.souls;
      campaign.sortiesFlown += 1;
      campaign.ledger.unshift({
        sortie: campaign.mission.name, result: `${campaign.mission.souls} jiwa`,
        score: landing.total, egtPeakC: Math.round(f.egtC),
      });
      campaign.message = `${landing.verdict}: +${landing.total} poin. Buka hangar [H] untuk fault filter.`;
      campaign.screen = "hangar";
    } else {
      goAround();
    }
  } else if (campaign.screen === "hangar") {
    if (which === 1) {
      campaign.funds -= 90;
      f.filterPct = 100;
      f.egtC = 585;
      campaign.activeFaultIds = campaign.activeFaultIds.filter((id) => id !== 0);
      campaign.message = "Filter diganti sendiri: gauge bersih, sortie berikutnya besok pagi.";
    } else {
      f.egtC += 14;
      f.borrowedDragPct = 3;
      f.weightKg += 42;
      campaign.borrowedPart = "Filter abu Merpati Posko";
      campaign.message = "Part pinjaman terpasang: EGT +14°C, drag +3%, berat +42 kg, terbang lagi sekarang.";
    }
    advanceToNextMission();
    campaign.screen = "cover";
  }
}

// Pilihan muatan hangar: berat, drag, dan EGT berubah berangka sesuai
// opsi yang dipilih, lalu pesan akibatnya tampil di pita bawah.
function choosePayload(index) {
  const option = payloadChoiceOptions(campaign)[index];
  const f = campaign.flight;
  f.weightKg = option.weightAfterKg;
  f.faultDragPct += option.dragDeltaPct;
  f.egtC += option.egtDeltaC;
  campaign.message = `${option.label}: berat ${option.weightAfterKg} kg, drag +${option.dragDeltaPct}%, EGT +${option.egtDeltaC}°C — ${option.note}.`;
}

// Sortie berikutnya: misi inti bergeser, checklist dan jendela direset,
// filter dan EGT terbawa apa adanya dari keputusan hangar.
function advanceToNextMission() {
  const index = CORE_MISSIONS.indexOf(campaign.mission);
  campaign.mission = CORE_MISSIONS[(index + 1) % CORE_MISSIONS.length];
  campaign.missionType = MISSION_TYPES[campaign.mission.type];
  campaign.flight.windowMin = campaign.missionType.windowMin;
  campaign.checklist = campaign.checklist.map((item, i) => ({ ...item, done: i < 3 }));
  campaign.radioLog = [
    `Posko Induk: misi berikutnya ${campaign.mission.name}.`,
    `Jendela ${campaign.missionType.windowMin} menit, beban ${campaign.missionType.loadKg} kg, jaga EGT.`,
  ];
}

// Buang beban darurat: berat turun, drag turun, skor misi berkurang.
function dropLoad() {
  const f = campaign.flight;
  f.weightKg = Math.max(1500, f.weightKg - 180);
  f.faultDragPct = Math.max(0, f.faultDragPct - 1);
  f.score = Math.max(0, f.score - 60);
  campaign.message = "Beban dibuang: berat −180 kg, drag −1%, skor −60.";
}

// Go-around dari final approach dengan biaya dari model.
function goAround() {
  const f = campaign.flight;
  const cost = goAroundCost(f);
  f.fuelL = cost.fuelAfterL;
  f.egtC = cost.egtAfterC;
  f.windowMin = cost.windowAfterMin;
  f.altitudeM += 160;
  campaign.message = `Go-around: bahan bakar ${cost.fuelAfterL} L, EGT ${cost.egtAfterC}°C, jendela ${cost.windowAfterMin} menit.`;
}

// Membaca input kontinu menjadi delta throttle/pitch/bank.
function readFlightInput() {
  return {
    throttleDelta: (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0),
    pitchDelta: (keys.has("arrowup") ? 1 : 0) - (keys.has("arrowdown") ? 1 : 0),
    bankDelta: (keys.has("arrowright") || keys.has("d") ? 1 : 0)
      - (keys.has("arrowleft") || keys.has("a") ? 1 : 0) + mouseSteer,
  };
}

// Satu frame: majukan model bila terbang, lalu gambar layar aktif.
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  const timeSec = (now - startTime) / 1000 + (shotParam ? 7.3 : 0);
  if (!campaign.paused && (campaign.screen === "cover" || campaign.screen === "cockpit")) {
    stepFlight(campaign.flight, readFlightInput(), dt, ashDensityAt(campaign.flight));
    mouseSteer = 0;
  }
  if (campaign.screen === "codex") drawCodexScreen(ctx, campaign);
  else if (campaign.screen === "hangar") drawHangarScreen(ctx, campaign);
  else if (campaign.screen === "cockpit") {
    drawWorld(ctx, campaign, timeSec, "cockpit");
    drawCockpitHud(ctx, campaign);
  } else {
    drawWorld(ctx, campaign, timeSec, "cover");
    drawCoverHud(ctx, campaign);
  }
  if (campaign.message) drawMessage(ctx, campaign.message);
  requestAnimationFrame(frame);
}

// Pita pesan akibat keputusan di atas footer.
function drawMessage(ctx2, text) {
  ctx2.fillStyle = "rgba(12,10,24,0.92)";
  ctx2.fillRect(230, 574, 820, 34);
  ctx2.fillStyle = "#7be495";
  ctx2.font = "bold 15.5px system-ui, sans-serif";
  ctx2.textAlign = "center";
  ctx2.fillText(text, 640, 596);
  ctx2.textAlign = "left";
}

requestAnimationFrame(frame);
