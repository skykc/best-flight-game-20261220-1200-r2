// verify-scale.mjs — menghitung skala kampanye langsung dari data game.
// Dijalankan lokal sebelum penyerahan; bukan bagian dari game yang diserahkan.
import { CORE_MISSIONS, MISSION_TYPES, ASH_CONDITIONS, AIRCRAFT, FEATS } from "./game/src/data-missions.js";
import { POSTS, EVAC_ROUTES, allDirectedRoutes } from "./game/src/data-posts-routes.js";
import { FAULTS, REFITS, BORROWABLE_PARTS } from "./game/src/data-faults-refits.js";
import { buildSortie } from "./game/src/data-missions.js";

const routes = allDirectedRoutes();
let sortieCount = 0;
let sample = null;
for (const mission of CORE_MISSIONS) {
  for (const route of EVAC_ROUTES) {
    for (const condition of ASH_CONDITIONS) {
      const sortie = buildSortie(mission, route, condition, AIRCRAFT[2]);
      sortieCount += 1;
      if (!sample) sample = sortie;
    }
  }
}
console.log(JSON.stringify({
  sorties: sortieCount,
  coreMissions: CORE_MISSIONS.length,
  evacRoutes: EVAC_ROUTES.length,
  ashConditions: ASH_CONDITIONS.length,
  missionTypes: MISSION_TYPES.length,
  posts: POSTS.length,
  directedRoutes: routes.length,
  faults: FAULTS.length,
  refits: REFITS.length,
  aircraft: AIRCRAFT.length,
  feats: FEATS.length,
  borrowableParts: BORROWABLE_PARTS.length,
  sampleSortie: sample,
}, null, 2));
