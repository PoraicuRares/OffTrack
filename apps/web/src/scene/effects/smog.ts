import * as THREE from "three";
import { CAMERA_POSITION } from "../config";

const CLEAR = new THREE.Color("#bfe8f7");
const GREY = new THREE.Color("#9aa3a8");
const DARK = new THREE.Color("#4b4f55");

export const share = (v: number) => Math.min(100, Math.max(0, v)) / 100;

/** Sky and fog colour for a smog level 0..100: light blue → grey → dark grey. */
export function skyColor(smog: number, out = new THREE.Color()): THREE.Color {
  const t = share(smog);
  return t < 0.5 ? out.copy(CLEAR).lerp(GREY, t * 2) : out.copy(GREY).lerp(DARK, (t - 0.5) * 2);
}

const NIGHT = new THREE.Color("#1b2440");

/** The sky colour pulled towards a deep night blue (`night` 0..1). */
export const nightSky = (color: THREE.Color, night: number): THREE.Color => color.lerp(NIGHT, 0.85 * night);

/** How far the camera sits from the island (Rig); fog is measured from the camera. */
export const CAMERA_DISTANCE = Math.hypot(...CAMERA_POSITION);

/** Fog starts gently and thickens fast; the island is ~±15 units around CAMERA_DISTANCE from the camera. */
export function fogRange(smog: number): [near: number, far: number] {
  const k = (1 - share(smog)) ** 4;
  const d = CAMERA_DISTANCE - 40; // the numbers below were tuned with the camera 40 units away
  // Even at full smog the city must stay readable: the city is the feedback (§16).
  return [d + 22 + 278 * k, d + 80 + 220 * k];
}

/** Colour saturation: smog greys the city, beauty makes it livelier. */
export const saturation = (smog: number, beauty: number) => (1 - 0.72 * share(smog)) * (0.9 + 0.3 * share(beauty));

export const brightness = (smog: number) => 1 - 0.16 * share(smog);

/** Street lamps fade out between 60 and 85 smog. */
export const lampGlow = (smog: number) => Math.min(1, Math.max(0, (85 - smog) / 25));

/** Lamps shine brighter in the dark (above 1 on purpose: the night scene is dim). */
export const lampBoost = (night: number) => 1 + 1.4 * night;

export const MAX_SMOG_CLOUDS = 14;
export const MAX_FAIR_CLOUDS = 6;

/** No smog clouds on a clean day, more as the smog rises. */
export const smogClouds = (smog: number) => Math.round(share((smog - 10) / 0.9) * MAX_SMOG_CLOUDS);

/** A few white clouds on a clear, pretty day. */
export const fairClouds = (smog: number, beauty: number) =>
  Math.round(MAX_FAIR_CLOUDS * (1 - share(smog * 2)) * (0.4 + 0.6 * share(beauty)));
