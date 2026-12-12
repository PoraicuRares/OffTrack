import { pick } from "../../core/random";
import { nature } from "../palette";
import type { BuildingType } from "../types";
import { awning, bush, chimney, door, flag, floors, flowerBox, gable, hipRoof, jitter, plinth, windows } from "./kit";

export const bakery: BuildingType = {
  key: "bakery",
  weight: 3,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level } = ctx;
    const w = jitter(ctx, 0.88);
    const d = 0.7;
    plinth(ctx, w, d);
    const top = floors(ctx, w, d, level >= 2 ? 2 : 1, 0.58);
    b.box(0.4, 0.24, 0.03, nature.lamp, { x: -w * 0.18, y: 0.22, z: d / 2 + 0.01, glow: true, tag: "detail" });
    door(ctx, w * 0.27, d / 2);
    awning(ctx, w * 0.95, 0.58, d / 2);
    if (level >= 2) windows(ctx, w, d, 0.82, 2, true);
    gable(ctx, w, d, top, 0.42, true);
    chimney(ctx, -w * 0.3, top + 0.05, -d * 0.1);
    b.box(0.34, 0.12, 0.03, skin.accent, { y: top - 0.12, z: d / 2 + 0.02, tag: "detail" });
    if (level >= 1) b.box(0.4, 0.05, 0.14, nature.woodDark, { x: -w * 0.18, y: 0.18, z: d / 2 + 0.2, tag: "detail" });
    if (level >= 3) flowerBox(ctx, w * 0.27, 0.62, d / 2 + 0.02);
  },
};

export const market: BuildingType = {
  key: "market",
  weight: 3,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level, rnd } = ctx;
    b.box(1.2, 0.06, 1.0, nature.plaza, { tag: "base" });
    const stalls = 2 + level;
    for (let i = 0; i < stalls; i++) {
      const a = (i / stalls) * Math.PI * 2 + 0.4;
      const x = Math.cos(a) * 0.32;
      const z = Math.sin(a) * 0.3;
      b.box(0.3, 0.2, 0.18, nature.wood, { x, y: 0.06, z, ry: -a });
      for (let k = 0; k < 3; k++) b.ico(0.04, pick(nature.flowers, rnd), { x: x - 0.08 + k * 0.08, y: 0.3, z, tag: "detail" });
      b.cyl(0.015, 0.015, 0.55, nature.woodDark, { x, y: 0.06, z, tag: "detail" }, 4);
      b.cone(0.26, 0.16, i % 2 ? skin.roof : skin.accent, { x, y: 0.56, z, tag: "roof" }, 8);
    }
    if (level >= 2) {
      for (const [x, z] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]] as const) {
        b.box(0.06, 0.8, 0.06, skin.trim, { x, y: 0.06, z });
      }
      hipRoof(ctx, 1.2, 1.0, 0.86, 0.32);
    }
    if (level >= 3) flag(ctx, 0, level >= 2 ? 1.15 : 0.7, 0, 0.35);
  },
};

export const tavern: BuildingType = {
  key: "tavern",
  weight: 2,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level } = ctx;
    const w = 0.95;
    const d = 0.74;
    plinth(ctx, w, d);
    const top = floors(ctx, w, d, 2, 0.52);
    for (const x of [-w / 2, -w / 6, w / 6, w / 2]) b.box(0.05, top - 0.08, 0.02, nature.woodDark, { x, y: 0.08, z: d / 2 + 0.01, tag: "detail" });
    b.box(w, 0.05, 0.02, nature.woodDark, { y: 0.6, z: d / 2 + 0.01, tag: "detail" });
    windows(ctx, w, d, 0.82, 3, true);
    b.box(0.3, 0.2, 0.03, nature.lamp, { x: -w * 0.3, y: 0.25, z: d / 2 + 0.02, glow: true, tag: "detail" });
    door(ctx, w * 0.25, d / 2);
    gable(ctx, w, d, top, 0.5, true);
    chimney(ctx, w * 0.3, top + 0.1, 0);
    b.box(0.03, 0.03, 0.26, nature.woodDark, { x: -w / 2 + 0.05, y: 0.75, z: d / 2 + 0.13, tag: "detail" });
    b.box(0.03, 0.18, 0.2, skin.accent, { x: -w / 2 + 0.05, y: 0.58, z: d / 2 + 0.2, tag: "detail" });
    if (level >= 1) for (let i = 0; i < 2; i++) b.cyl(0.08, 0.08, 0.2, nature.wood, { x: w / 2 + 0.05, z: d / 2 - 0.1 - i * 0.18, tag: "detail" }, 8);
    if (level >= 2) {
      floors(ctx, 0.4, 0.5, 1, 0.5, { x: -w / 2 - 0.2, z: -0.1 });
      b.prism(0.48, 0.28, 0.58, skin.roof2, { x: -w / 2 - 0.2, y: 0.58, z: -0.1, tag: "roof" });
    }
    if (level >= 3) b.ico(0.05, nature.lamp, { x: w * 0.25, y: 0.55, z: d / 2 + 0.1, glow: true, tag: "detail" });
  },
};

export const workshop: BuildingType = {
  key: "workshop",
  weight: 3,
  rings: [1, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    const w = jitter(ctx, 0.9);
    const d = 0.66;
    plinth(ctx, w, d);
    const top = floors(ctx, w, d, 1, 0.62);
    b.box(0.36, 0.4, 0.03, nature.woodDark, { x: -w * 0.15, y: 0.08, z: d / 2 + 0.01, tag: "detail" });
    b.box(0.03, 0.38, 0.035, skin.trim, { x: -w * 0.15, y: 0.09, z: d / 2 + 0.02, rz: 0.75, tag: "detail" });
    windows(ctx, w * 0.5, d, 0.32, 1, false, { x: w * 0.25 });
    b.box(w + 0.16, 0.06, d + 0.22, skin.roof, { y: top + 0.08, rx: 0.2, tag: "roof" });
    for (let i = 0; i < 2 + level; i++) b.box(0.16, 0.16, 0.16, nature.wood, { x: w / 2 + 0.12, y: (i % 2) * 0.16, z: d / 2 - 0.12 - Math.floor(i / 2) * 0.19, ry: i * 0.3, tag: "detail" });
    if (level >= 2) {
      floors(ctx, 0.42, 0.42, 1, 0.42, { x: -w / 2 - 0.18, z: -0.12 });
      b.box(0.52, 0.05, 0.52, skin.roof2, { x: -w / 2 - 0.18, y: 0.55, z: -0.12, rx: 0.2, tag: "roof" });
    }
    if (level >= 3) chimney(ctx, w * 0.3, top + 0.05, -0.15);
  },
};

export const SHOPS: readonly BuildingType[] = [bakery, market, tavern, workshop];
