import { pick, range, rndFor } from "../core/random";
import { nature } from "./palette";
import type { DecorKind } from "./types";

/** Small props. Each variant is built once and reused; add a kind here and use its key in a decor rule. */
const kinds: DecorKind[] = [
  {
    key: "tree",
    variants: 6,
    build(b, v) {
      const rnd = rndFor("tree", v);
      const s = range(rnd, 0.85, 1.25);
      b.cyl(0.06 * s, 0.09 * s, 0.42 * s, nature.trunk, {}, 6);
      const crown = pick(nature.leaf, rnd);
      b.ico(0.36 * s, crown, { y: 0.68 * s });
      b.ico(0.24 * s, pick(nature.leaf, rnd), { x: 0.18 * s, y: 0.52 * s, z: 0.08 * s });
      if (v % 3 === 0) b.ico(0.22 * s, crown, { x: -0.16 * s, y: 0.86 * s, z: -0.06 * s });
    },
  },
  {
    key: "pine",
    variants: 4,
    build(b, v) {
      const rnd = rndFor("pine", v);
      const s = range(rnd, 0.85, 1.3);
      const c = pick(nature.pine, rnd);
      b.cyl(0.05 * s, 0.07 * s, 0.25 * s, nature.trunk, {}, 6);
      b.cone(0.36 * s, 0.55 * s, c, { y: 0.2 * s }, 7);
      b.cone(0.28 * s, 0.48 * s, c, { y: 0.5 * s }, 7);
      b.cone(0.18 * s, 0.38 * s, c, { y: 0.8 * s }, 7);
    },
  },
  {
    key: "birch",
    variants: 3,
    build(b, v) {
      const rnd = rndFor("birch", v);
      const s = range(rnd, 0.9, 1.2);
      b.cyl(0.04 * s, 0.05 * s, 0.75 * s, "#f3efe6", {}, 6);
      b.ico(0.26 * s, "#9ccf5f", { y: 0.85 * s, sy: 1.3 });
    },
  },
  {
    key: "blossom",
    variants: 3,
    build(b, v) {
      const s = 0.9 + v * 0.1;
      b.cyl(0.05 * s, 0.08 * s, 0.4 * s, nature.trunk, {}, 6);
      b.ico(0.32 * s, nature.blossom[v % nature.blossom.length]!, { y: 0.62 * s });
      b.ico(0.18 * s, "#ffffff", { x: 0.14 * s, y: 0.78 * s, z: 0.1 * s });
    },
  },
  {
    key: "bush",
    variants: 4,
    build(b, v) {
      const rnd = rndFor("bush", v);
      const c = pick(nature.leaf, rnd);
      b.ico(0.16, c, { y: 0.12, sy: 0.8 });
      b.ico(0.12, c, { x: 0.13, y: 0.09, z: 0.05 });
      if (v >= 2) for (let i = 0; i < 3; i++) b.ico(0.05, pick(nature.flowers, rnd), { x: 0.06 * i - 0.02, y: 0.22, z: 0.05 * (i - 1) });
    },
  },
  {
    key: "flowers",
    variants: 6,
    build(b, v) {
      const rnd = rndFor("flowers", v);
      const main = nature.flowers[v % nature.flowers.length]!;
      // A leafy mound under the blooms so a patch reads as a patch from the zoomed-out camera.
      b.ico(0.26, "#5aa845", { y: 0.02, sy: 0.35 });
      for (let i = 0; i < 11; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 0.27;
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        b.ico(range(rnd, 0.06, 0.085), rnd() < 0.7 ? main : pick(nature.flowers, rnd), { x, y: 0.12 + range(rnd, 0, 0.05), z });
      }
    },
  },
  {
    key: "flowerbed",
    variants: 4,
    build(b, v) {
      const rnd = rndFor("bed", v);
      b.box(0.6, 0.08, 0.26, nature.stone);
      b.box(0.54, 0.04, 0.2, nature.soil, { y: 0.08 });
      for (let i = 0; i < 6; i++) {
        const x = -0.22 + i * 0.088;
        b.ico(0.06, "#4f9e45", { x, y: 0.12, z: 0, sy: 0.7 });
        b.ico(0.065, pick(nature.flowers, rnd), { x, y: 0.18, z: range(rnd, -0.04, 0.04) });
      }
    },
  },
  {
    key: "rock",
    variants: 3,
    build(b, v) {
      const rnd = rndFor("rock", v);
      b.ico(0.16 + v * 0.04, rnd() < 0.5 ? nature.stone : nature.stoneDark, { y: 0.06, sy: 0.6, ry: rnd() * 3 });
      if (v > 0) b.ico(0.08, nature.stone, { x: 0.15, y: 0.03, z: 0.05, sy: 0.7 });
    },
  },
  {
    key: "lamp",
    variants: 1,
    build(b) {
      b.cyl(0.05, 0.06, 0.06, nature.stoneDark, {}, 6);
      b.cyl(0.02, 0.025, 0.62, "#4a4a52", {}, 5);
      b.box(0.1, 0.12, 0.1, nature.lamp, { y: 0.62, glow: true });
      b.cone(0.09, 0.07, "#4a4a52", { y: 0.74 }, 4);
    },
  },
  {
    key: "bench",
    variants: 1,
    build(b) {
      b.box(0.42, 0.04, 0.14, nature.wood, { y: 0.14 });
      b.box(0.42, 0.12, 0.03, nature.wood, { y: 0.18, z: -0.06 });
      for (const x of [-0.17, 0.17]) b.box(0.03, 0.14, 0.12, "#4a4a52", { x });
    },
  },
  {
    key: "haystack",
    variants: 2,
    build(b, v) {
      b.cone(0.26, 0.38 + v * 0.08, "#e9c86a", {}, 8);
      b.cyl(0.26, 0.26, 0.06, "#dcb655", {}, 8);
    },
  },
  {
    key: "barrel",
    variants: 2,
    build(b, v) {
      for (let i = 0; i <= v; i++) b.cyl(0.08, 0.08, 0.2, nature.wood, { x: i * 0.17 }, 8);
    },
  },
  {
    key: "reeds",
    variants: 3,
    build(b, v) {
      const rnd = rndFor("reeds", v);
      for (let i = 0; i < 6; i++) b.cyl(0.006, 0.012, range(rnd, 0.22, 0.4), "#7aa64a", { x: range(rnd, -0.12, 0.12), z: range(rnd, -0.12, 0.12), rz: range(rnd, -0.2, 0.2) }, 3);
    },
  },
  {
    key: "stump",
    variants: 1,
    build(b) {
      b.cyl(0.09, 0.11, 0.12, nature.trunk, {}, 7);
      b.cyl(0.08, 0.08, 0.01, nature.wood, { y: 0.12 }, 7);
    },
  },
];

export const DECOR: ReadonlyMap<string, DecorKind> = new Map(kinds.map((k) => [k.key, k]));
