import * as THREE from "three";
import { mulberry32 } from "../layout/random";
import { boxGeo, coneGeo, cylGeo, icoGeo, mat, part } from "./materials";
import { palette as p } from "./palette";

/** Low-poly tree: trunk + two stacked cones, or a round crown, picked from the seed. */
export function makeTree(seed: number): THREE.Group {
  const g = new THREE.Group();
  const rnd = mulberry32(seed);
  const s = 0.8 + rnd() * 0.5;
  part(g, cylGeo(0.07, 0.1, 0.4), mat(p.trunk));
  if (rnd() > 0.4) {
    part(g, coneGeo(0.38, 0.7), mat(p.leaf), 0, 0.3);
    part(g, coneGeo(0.28, 0.55), mat(p.leafLight), 0, 0.7);
  } else {
    part(g, icoGeo(0.4), mat(p.leaf), 0, 0.75);
  }
  g.scale.setScalar(s);
  g.name = "tree"; // M2: smog greys these out
  return g;
}

/** A few small flowers on a patch of grass. */
export function makeFlowers(seed: number): THREE.Group {
  const g = new THREE.Group();
  const rnd = mulberry32(seed);
  for (let i = 0; i < 6; i++) {
    const color = p.flowers[Math.floor(rnd() * p.flowers.length)]!;
    const f = part(g, icoGeo(0.07), mat(color), (rnd() - 0.5) * 0.9, 0.1, (rnd() - 0.5) * 0.9);
    f.scale.y = 0.8;
  }
  return g;
}

export function makeLamp(): THREE.Group {
  const g = new THREE.Group();
  part(g, cylGeo(0.03, 0.04, 0.8, 5), mat(p.stone));
  part(g, icoGeo(0.1), mat(p.lampLight, p.lampLight), 0, 0.85);
  g.name = "lamp"; // M2: smog turns these off
  return g;
}

export function makeBench(): THREE.Group {
  const g = new THREE.Group();
  part(g, boxGeo(0.6, 0.06, 0.2), mat(p.wood), 0, 0.2);
  part(g, boxGeo(0.6, 0.18, 0.04), mat(p.wood), 0, 0.26, -0.09);
  part(g, boxGeo(0.05, 0.2, 0.18), mat(p.trunk), -0.25);
  part(g, boxGeo(0.05, 0.2, 0.18), mat(p.trunk), 0.25);
  return g;
}
