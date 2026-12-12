import { pick } from "../../core/random";
import { nature } from "../palette";
import type { BuildingType } from "../types";
import { bush, door, fence, floors, plinth } from "./kit";

export const windmill: BuildingType = {
  key: "windmill",
  weight: 2,
  rings: [2, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    const h = 1.25 + (level >= 2 ? 0.25 : 0);
    b.cyl(0.42, 0.46, 0.08, nature.stoneDark, { tag: "base" }, 8);
    b.cyl(0.24, 0.4, h, skin.wall, {}, 8);
    b.cone(0.34, 0.42, skin.roof, { y: h, tag: "roof" }, 8);
    b.box(0.08, 0.2, 0.03, skin.window, { y: h * 0.55, z: 0.32, tag: "detail" });
    door(ctx, 0, 0.39);
    b.anim("spin", { y: h - 0.05, z: 0.36 }, () => {
      b.cyl(0.06, 0.06, 0.08, nature.woodDark, { rx: Math.PI / 2, z: -0.04, tag: "roof" }, 6);
      for (let i = 0; i < 4; i++) {
        b.at({ rz: (i * Math.PI) / 2 }, () => {
          b.box(0.05, 0.62, 0.03, nature.woodDark, { tag: "roof" });
          b.box(0.16, 0.48, 0.015, skin.trim, { x: 0.1, y: 0.13, tag: "roof" });
        });
      }
    });
    if (level >= 1) {
      floors(ctx, 0.34, 0.3, 1, 0.36, { x: -0.48, z: -0.2 });
      b.prism(0.42, 0.2, 0.38, skin.roof2, { x: -0.48, y: 0.44, z: -0.2, tag: "roof" });
    }
    if (level >= 3) for (const x of [0.4, -0.2]) bush(ctx, x, 0.45, 0.09);
  },
};

export const barn: BuildingType = {
  key: "barn",
  weight: 3,
  rings: [3, 4],
  build(ctx) {
    const { b, skin, level, rnd } = ctx;
    const w = 0.85;
    const d = 0.95;
    plinth(ctx, w, d);
    const red = rnd() < 0.6 ? "#c0504d" : skin.roof;
    b.box(w, 0.62, d, red);
    b.prism(w + 0.08, 0.26, d + 0.12, red, { y: 0.62 });
    b.prism(w * 0.62, 0.22, d + 0.14, skin.roof2, { y: 0.84, tag: "roof" });
    b.prism(w + 0.14, 0.12, d + 0.14, skin.roof2, { y: 0.66, tag: "roof" });
    b.box(0.42, 0.44, 0.03, skin.trim, { y: 0.08, z: d / 2 + 0.01, tag: "detail" });
    b.box(0.36, 0.4, 0.035, red, { y: 0.1, z: d / 2 + 0.02, tag: "detail" });
    for (const rz of [0.83, -0.83]) b.box(0.03, 0.52, 0.04, skin.trim, { y: 0.06, z: d / 2 + 0.03, rz, tag: "detail" });
    if (level >= 1) {
      for (let i = 0; i < 2 + level; i++) {
        b.cyl(0.11, 0.11, 0.2, "#e9c86a", { x: w / 2 + 0.15, y: 0.11, z: d / 2 - 0.15 - i * 0.24, rz: Math.PI / 2, tag: "detail" }, 8);
      }
    }
    if (level >= 2) {
      b.cyl(0.2, 0.2, 1.15, nature.stone, { x: -w / 2 - 0.2, z: -0.25 }, 10);
      b.dome(0.21, skin.roof2, { x: -w / 2 - 0.2, y: 1.15, z: -0.25, tag: "roof" });
    }
    if (level >= 3) fence(ctx, 1.0, d / 2 + 0.2);
  },
};

export const granary: BuildingType = {
  key: "granary",
  weight: 2,
  rings: [3, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    const silos = 2 + (level >= 2 ? 1 : 0);
    b.box(1.1, 0.06, 0.7, nature.stoneDark, { tag: "base" });
    for (let i = 0; i < silos; i++) {
      const x = -0.32 + i * 0.32;
      const h = 0.9 + ((i * 7) % 3) * 0.12 + level * 0.05;
      b.cyl(0.15, 0.15, h, i % 2 ? nature.stone : skin.wall, { x, z: -0.14 }, 10);
      b.dome(0.16, skin.roof, { x, y: h, z: -0.14, tag: "roof" });
      b.box(0.31, 0.03, 0.03, nature.stoneDark, { x, y: h * 0.5, z: 0.01, tag: "detail" });
    }
    floors(ctx, 0.5, 0.3, 1, 0.38, { x: 0.25, z: 0.2 });
    b.box(0.6, 0.05, 0.4, skin.roof2, { x: 0.25, y: 0.48, z: 0.2, rx: -0.15, tag: "roof" });
    door(ctx, 0.25, 0.35);
    if (level >= 1) for (let i = 0; i < 3; i++) b.box(0.13, 0.13, 0.13, nature.wood, { x: -0.38 + i * 0.15, z: 0.26, tag: "detail" });
  },
};

export const greenhouse: BuildingType = {
  key: "greenhouse",
  weight: 2,
  rings: [2, 4],
  build(ctx) {
    const { b, level, rnd } = ctx;
    const houses = level >= 2 ? 2 : 1;
    for (let k = 0; k < houses; k++) {
      const x = houses === 1 ? 0 : -0.28 + k * 0.56;
      const w = houses === 1 ? 0.7 : 0.48;
      b.box(w, 0.16, 0.9, nature.stone, { x, tag: "base" });
      b.box(w - 0.04, 0.3, 0.86, nature.glass, { x, y: 0.16 });
      b.prism(w + 0.02, 0.28, 0.88, nature.glass, { x, y: 0.46, tag: "roof" });
      for (let i = 0; i < 4; i++) b.box(w + 0.02, 0.025, 0.025, "#ffffff", { x, y: 0.46, z: -0.42 + i * 0.28, tag: "detail" });
      b.box(0.025, 0.025, 0.9, "#ffffff", { x, y: 0.73, tag: "roof" });
    }
    for (let i = 0; i < 2 + level; i++) {
      b.box(0.5, 0.06, 0.14, nature.soil, { x: 0.7 - 0.04 * i, z: -0.3 + i * 0.22, ry: Math.PI / 2, tag: "detail" });
      b.ico(0.05, pick(nature.flowers, rnd), { x: 0.7 - 0.04 * i, y: 0.1, z: -0.3 + i * 0.22, tag: "detail" });
    }
  },
};

export const RURAL: readonly BuildingType[] = [windmill, barn, granary, greenhouse];
