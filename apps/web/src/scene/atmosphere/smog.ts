import * as THREE from "three";

const CLEAR = new THREE.Color("#bfe8f7");
const GREY = new THREE.Color("#9aa3a8");
const DARK = new THREE.Color("#4b4f55");

const share = (smog: number) => Math.min(100, Math.max(0, smog)) / 100;

/** Sky and fog colour for a smog level 0..100: light blue → grey → dark grey. */
export function skyColor(smog: number): THREE.Color {
  const t = share(smog);
  return t < 0.5 ? CLEAR.clone().lerp(GREY, t * 2) : GREY.clone().lerp(DARK, (t - 0.5) * 2);
}

/** Fog starts gently and thickens fast; the island is ~32–48 units from the camera. */
export function fogRange(smog: number): [near: number, far: number] {
  const k = (1 - share(smog)) ** 4;
  // Even at full smog the ruins must stay readable: the city is the feedback (§16).
  return [18 + 282 * k, 66 + 234 * k];
}

export const MAX_CLOUDS = 11;

/** No clouds on a clean day, more of them as the smog rises. */
export const cloudCount = (smog: number) => Math.round(share((smog - 10) / 0.9) * MAX_CLOUDS);
