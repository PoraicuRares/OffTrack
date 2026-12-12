import * as THREE from "three";
import { mulberry32 } from "../layout/random";
import { boxGeo, coneGeo, cylGeo, mat, part, prismGeo } from "./materials";
import { palette as p } from "./palette";

/** Procedural variant keys the engine puts in `SlotView.model` (ARCHITECTURE §8). */
export const HOUSE_VARIANTS = [
  "house_coral",
  "house_blue",
  "house_yellow",
  "house_tall",
  "market",
  "windmill",
  "tower",
] as const;

type HouseSpec = { wall: string; roof: string; w: number; h: number; d: number; roofH: number };
const HOUSES: Record<string, HouseSpec> = {
  house_coral: { wall: p.wall, roof: p.coral, w: 1.1, h: 0.8, d: 0.9, roofH: 0.55 },
  house_blue: { wall: p.wall, roof: p.blue, w: 1.0, h: 0.9, d: 1.0, roofH: 0.6 },
  house_yellow: { wall: p.wallPink, roof: p.yellow, w: 1.2, h: 0.7, d: 0.9, roofH: 0.5 },
  house_tall: { wall: p.wallPink, roof: p.coral, w: 0.9, h: 1.5, d: 0.9, roofH: 0.6 },
};

function house(g: THREE.Group, s: HouseSpec): void {
  part(g, boxGeo(s.w, s.h, s.d), mat(s.wall));
  part(g, prismGeo(s.w + 0.16, s.roofH, s.d + 0.16), mat(s.roof), 0, s.h);
  part(g, boxGeo(0.22, 0.4, 0.04), mat(p.door), -s.w * 0.2, 0, s.d / 2 + 0.01);
  part(g, boxGeo(0.2, 0.2, 0.04), mat(p.window), s.w * 0.25, s.h * 0.4, s.d / 2 + 0.01);
  part(g, boxGeo(0.16, 0.35, 0.16), mat(p.stone), s.w * 0.28, s.h + s.roofH * 0.35, -s.d * 0.15);
}

function market(g: THREE.Group): void {
  part(g, boxGeo(1.5, 0.6, 1.0), mat(p.wall));
  for (let i = 0; i < 5; i++) {
    part(g, boxGeo(0.34, 0.08, 1.2), mat(i % 2 ? p.wall : p.coral), -0.64 + i * 0.32, 0.6);
  }
  part(g, boxGeo(0.5, 0.3, 0.04), mat(p.window), 0, 0.2, 0.51);
  part(g, boxGeo(0.3, 0.3, 0.3), mat(p.wood), 0.5, 0, 0.75);
}

function windmill(g: THREE.Group): void {
  part(g, cylGeo(0.3, 0.5, 1.6), mat(p.wall));
  part(g, coneGeo(0.42, 0.5), mat(p.coral), 0, 1.6);
  const blades = new THREE.Group();
  blades.name = "blades"; // M2 spins this group
  blades.position.set(0, 1.35, 0.4);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    part(arm, boxGeo(0.14, 0.8, 0.04), mat(p.wood), 0, 0.02);
    blades.add(arm);
  }
  g.add(blades);
}

function tower(g: THREE.Group): void {
  part(g, cylGeo(0.42, 0.48, 1.7), mat(p.stone));
  part(g, coneGeo(0.62, 0.8), mat(p.blue), 0, 1.7);
  part(g, boxGeo(0.14, 0.26, 0.04), mat(p.window), 0, 1.0, 0.45);
}

/** A standing building for a variant key; unknown keys fall back to a coral house. */
export function makeBuilding(model: string): THREE.Group {
  const g = new THREE.Group();
  if (model === "market") market(g);
  else if (model === "windmill") windmill(g);
  else if (model === "tower") tower(g);
  else house(g, HOUSES[model] ?? HOUSES.house_coral!);
  return g;
}

/** Broken walls and scattered blocks (ruin state). */
export function makeRubble(seed: number): THREE.Group {
  const g = new THREE.Group();
  const rnd = mulberry32(seed);
  part(g, boxGeo(0.8, 0.45, 0.12), mat(p.rubble), -0.1, 0, 0.25, 0.2);
  part(g, boxGeo(0.12, 0.3, 0.6), mat(p.rubbleDark), 0.35, 0, -0.1, 0.1);
  for (let i = 0; i < 8; i++) {
    const s = 0.12 + rnd() * 0.22;
    const m = part(g, boxGeo(s, s * 0.8, s), mat(i % 2 ? p.rubble : p.rubbleDark));
    m.position.set((rnd() - 0.5) * 1.1, 0, (rnd() - 0.5) * 1.0);
    m.rotation.set(rnd() * 0.5, rnd() * Math.PI, rnd() * 0.5);
  }
  return g;
}

/** Wooden frame shown while a building is being (re)built. */
export function makeScaffolding(): THREE.Group {
  const g = new THREE.Group();
  const wood = mat(p.wood);
  for (const sx of [-0.5, 0.5]) {
    for (const sz of [-0.5, 0.5]) part(g, boxGeo(0.07, 1.3, 0.07), wood, sx, 0, sz);
  }
  for (const y of [0.4, 0.85, 1.25]) {
    for (const s of [-0.5, 0.5]) {
      part(g, boxGeo(1.07, 0.06, 0.06), wood, 0, y, s);
      part(g, boxGeo(0.06, 0.06, 1.07), wood, s, y, 0);
    }
  }
  return g;
}
