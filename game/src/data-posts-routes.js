// data-posts-routes.js — jaringan pos SAR di lereng gunung berapi.
// Dua belas pos (posko induk + pos lereng/desa) dengan koordinat lokal km;
// route berarah antarpos dihitung dari koordinat itu, bukan diketik manual.

// Posko induk di kaki selatan, pos lain menyebar di lereng dan desa sekitar.
// x/y dalam km dari posko, elevasi meter di atas permukaan laut.
export const POSTS = [
  { name: "Posko Induk Senja", x: 0, y: 0, elevationM: 820, runwayM: 640, fuel: true },
  { name: "Pos Kaliurang", x: -6, y: 11, elevationM: 1240, runwayM: 380, fuel: false },
  { name: "Pos Tenda Medis", x: 4, y: 9, elevationM: 1185, runwayM: 340, fuel: true },
  { name: "Dusun Atas Barat", x: -13, y: 7, elevationM: 1420, runwayM: 300, fuel: false },
  { name: "Pos Bibir Jurang", x: -3, y: 17, elevationM: 1690, runwayM: 260, fuel: false },
  { name: "Pos Lereng Timur", x: 11, y: 13, elevationM: 1510, runwayM: 320, fuel: true },
  { name: "Pos Pengamat Kawah", x: 1, y: 21, elevationM: 1980, runwayM: 240, fuel: false },
  { name: "Dusun Terisolasi", x: -16, y: 15, elevationM: 1565, runwayM: 280, fuel: false },
  { name: "Pos Genset Selatan", x: 8, y: 3, elevationM: 940, runwayM: 420, fuel: true },
  { name: "Kandang Komunal", x: 15, y: 6, elevationM: 1080, runwayM: 460, fuel: false },
  { name: "Pos Punggungan", x: 6, y: 19, elevationM: 1845, runwayM: 255, fuel: false },
  { name: "Pos Bendungan Lahar", x: -10, y: 20, elevationM: 1730, runwayM: 270, fuel: false },
];

// Menghitung route berarah dari pos A ke pos B: jarak datar, beda elevasi,
// ketinggian jelajah aman, heading, dan jendela angin dari arah lereng.
export function computeRoute(fromIndex, toIndex) {
  const a = POSTS[fromIndex];
  const b = POSTS[toIndex];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distanceKm = Math.round(Math.hypot(dx, dy) * 10) / 10;
  const climbM = b.elevationM - a.elevationM;
  const cruiseAltitudeM = Math.max(a.elevationM, b.elevationM) + 420;
  const headingDeg = Math.round((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
  const windWindowKt = 10 + Math.round(Math.abs(climbM) / 90);
  return { from: a.name, to: b.name, fromIndex, toIndex, distanceKm, climbM, cruiseAltitudeM, headingDeg, windWindowKt };
}

// Semua route berarah antarpos yang berbeda: jaringan penuh pos-ke-pos.
export function allDirectedRoutes() {
  const routes = [];
  for (let i = 0; i < POSTS.length; i++) {
    for (let j = 0; j < POSTS.length; j++) {
      if (i !== j) routes.push(computeRoute(i, j));
    }
  }
  return routes;
}

// Route evakuasi bernama dari posko induk: koridor yang dipakai kombinasi
// sortie, masing-masing dengan profil abu dan titik putar yang khas.
export const EVAC_ROUTES = [
  { name: "Koridor Senja langsung", toPost: 1, distanceKm: 12.5, cruiseAltitudeM: 1660, ashShare: 0.75, turnPoint: "Sungai kering" },
  { name: "Lembah Kaliurang memutar", toPost: 1, distanceKm: 19.8, cruiseAltitudeM: 1740, ashShare: 0.25, turnPoint: "Jembatan pinus" },
  { name: "Punggungan timur tinggi", toPost: 5, distanceKm: 17.0, cruiseAltitudeM: 1980, ashShare: 0.41, turnPoint: "Menara radio" },
  { name: "Sela front barat", toPost: 3, distanceKm: 14.8, cruiseAltitudeM: 1890, ashShare: 0.58, turnPoint: "Kebun kopi" },
  { name: "Jalur kawah utara", toPost: 6, distanceKm: 21.0, cruiseAltitudeM: 2450, ashShare: 0.83, turnPoint: "Batu pengamat" },
  { name: "Tepi lahar dingin", toPost: 11, distanceKm: 22.4, cruiseAltitudeM: 2180, ashShare: 0.47, turnPoint: "Bendungan" },
  { name: "Pesisir kabut selatan", toPost: 8, distanceKm: 8.5, cruiseAltitudeM: 1380, ashShare: 0.19, turnPoint: "Sawah senja" },
  { name: "Lereng kandang timur", toPost: 9, distanceKm: 16.2, cruiseAltitudeM: 1520, ashShare: 0.33, turnPoint: "Padang rumput" },
  { name: "Punggungan pendaki", toPost: 10, distanceKm: 19.9, cruiseAltitudeM: 2320, ashShare: 0.66, turnPoint: "Shelter pendaki" },
];

// Pos terdekat dari titik peta, dipakai radio SAR menyebut target terdekat.
export function nearestPost(x, y) {
  let best = POSTS[0];
  let bestDist = Infinity;
  for (const post of POSTS) {
    const d = Math.hypot(post.x - x, post.y - y);
    if (d < bestDist) { bestDist = d; best = post; }
  }
  return { post: best, distanceKm: Math.round(bestDist * 10) / 10 };
}
