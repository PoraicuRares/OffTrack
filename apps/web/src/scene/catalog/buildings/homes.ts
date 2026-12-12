import { pick } from "../../core/random";
import { nature } from "../palette";
import type { BuildingType } from "../types";
import { bush, chimney, door, fence, flag, floors, flowerBox, gable, hipRoof, jitter, plinth, porch, windows } from "./kit";

export const cottage: BuildingType = {
  key: "cottage",
  weight: 6,
  rings: [1, 4],
  build(ctx) {
    const { b, skin, level, rnd } = ctx;
    const w = jitter(ctx, 0.9);
    const d = jitter(ctx, 0.72);
    plinth(ctx, w, d);
    const top = floors(ctx, w, d, 1, 0.6);
    windows(ctx, w, d, 0.3, 2);
    door(ctx, 0, d / 2);
    gable(ctx, w, d, top, 0.48, rnd() < 0.6);
    chimney(ctx, w * 0.28, top + 0.08, -d * 0.18);
    if (level >= 1) for (const x of [-w / 4, w / 4]) flowerBox(ctx, x, 0.26, d / 2);
    if (level >= 2) porch(ctx, 0.42, d / 2);
    if (level >= 3) {
      b.box(0.26, 0.2, 0.22, skin.wall2, { y: top + 0.02, z: d * 0.12, tag: "roof" });
      b.prism(0.34, 0.16, 0.3, skin.roof2, { y: top + 0.22, z: d * 0.12, ry: Math.PI / 2, tag: "roof" });
      bush(ctx, -w / 2 - 0.12, d / 2 - 0.05);
    }
  },
};

export const townhouse: BuildingType = {
  key: "townhouse",
  weight: 5,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level } = ctx;
    const w = jitter(ctx, 0.66);
    const d = jitter(ctx, 0.66);
    const n = 2 + (level >= 2 ? 1 : 0) + (level >= 3 ? 1 : 0);
    plinth(ctx, w, d);
    const top = floors(ctx, w, d, n, 0.5);
    windows(ctx, w, d, 0.24, 1, false, { x: w * 0.2 });
    for (let i = 1; i < n; i++) windows(ctx, w, d, 0.24 + i * 0.5, 2, true);
    door(ctx, -w * 0.22, d / 2);
    gable(ctx, w, d, top, 0.42);
    chimney(ctx, -w * 0.25, top + 0.05, -d * 0.2);
    if (level >= 1) {
      b.box(w * 0.7, 0.04, 0.16, nature.stoneDark, { y: 0.58, z: d / 2 + 0.08, tag: "detail" });
      b.box(w * 0.7, 0.12, 0.02, skin.trim, { y: 0.62, z: d / 2 + 0.16, tag: "detail" });
      flowerBox(ctx, w * 0.2, 0.62, d / 2 + 0.06);
    }
    if (level >= 3) flag(ctx, w * 0.3, top + 0.1, d * 0.3, 0.35);
  },
};

export const villa: BuildingType = {
  key: "villa",
  weight: 3,
  rings: [1, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    plinth(ctx, 1.1, 0.95);
    const top = floors(ctx, 1.0, 0.55, 1 + (level >= 2 ? 1 : 0), 0.58, { z: -0.15 });
    windows(ctx, 1.0, 0.55, 0.3, 3, false, { z: -0.15 });
    hipRoof(ctx, 1.0, 0.55, top, 0.38, { z: -0.15 });
    const wingTop = floors(ctx, 0.42, 0.42, 1, 0.58, { x: 0.29, z: 0.3 });
    windows(ctx, 0.42, 0.42, 0.3, 1, false, { x: 0.29, z: 0.3 });
    hipRoof(ctx, 0.42, 0.42, wingTop, 0.3, { x: 0.29, z: 0.3 });
    door(ctx, -0.2, 0.13);
    if (level >= 1) for (const x of [-0.42, -0.08]) flowerBox(ctx, x, 0.26, 0.13);
    if (level >= 2) {
      b.cyl(0.17, 0.17, top + 0.2, skin.wall2, { x: -0.45, z: -0.32 }, 8);
      b.cone(0.23, 0.38, skin.roof, { x: -0.45, y: top + 0.28, z: -0.32, tag: "roof" }, 8);
    }
    if (level >= 3) {
      flag(ctx, -0.45, top + 0.62, -0.32, 0.3);
      bush(ctx, -0.5, 0.35, 0.1);
      bush(ctx, 0.05, 0.42, 0.09);
    }
  },
};

export const rowhouses: BuildingType = {
  key: "rowhouses",
  weight: 4,
  rings: [1, 3],
  build(ctx) {
    const { skin, level, rnd } = ctx;
    const units = level >= 2 ? 3 : 2;
    const uw = 0.37;
    const d = 0.66;
    plinth(ctx, uw * units, d);
    for (let i = 0; i < units; i++) {
      const x = -((units - 1) * uw) / 2 + i * uw;
      const unit = { ...ctx, skin: { ...skin, wall: i % 2 ? skin.wall2 : skin.wall, roof: i % 2 ? skin.roof2 : skin.roof } };
      const top = floors(unit, uw, d, 2 + (level >= 3 ? 1 : 0), 0.48, { x });
      windows(unit, uw, d, 0.7, 1, false, { x });
      door(unit, x, d / 2);
      gable(unit, uw, d, top, 0.36, false, { x });
      if (level >= 1 && rnd() < 0.7) flowerBox(unit, x, 0.66, d / 2);
    }
    if (level >= 1) chimney(ctx, 0, 1.1, -0.15);
    if (level >= 3) fence(ctx, uw * units, d / 2 + 0.14);
    if (rnd() < 0.3) ctx.b.box(0.08, 0.08, 0.08, pick(nature.flowers, rnd), { x: uw * units * 0.5, z: d / 2 + 0.1, tag: "detail" });
  },
};

export const cabin: BuildingType = {
  key: "cabin",
  weight: 3,
  rings: [2, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    const w = jitter(ctx, 0.8);
    const d = jitter(ctx, 0.62);
    plinth(ctx, w, d);
    for (let i = 0; i < 5; i++) b.box(w, 0.11, d, i % 2 ? nature.woodDark : nature.wood, { y: 0.08 + i * 0.11 });
    windows(ctx, w, d, 0.28, 1);
    door(ctx, w * 0.25, d / 2);
    b.prism(w + 0.18, 0.5, d + 0.18, skin.roof2, { y: 0.63, tag: "roof" });
    chimney(ctx, -w * 0.3, 0.7, 0);
    if (level >= 1) for (let i = 0; i < 6; i++) b.cyl(0.05, 0.05, 0.28, nature.wood, { x: w / 2 + 0.12, y: 0.05 + (i % 3) * 0.1, z: -0.18 + Math.floor(i / 3) * 0.1, rx: Math.PI / 2, tag: "detail" }, 6);
    if (level >= 2) porch(ctx, w * 0.8, d / 2, 0.45);
    if (level >= 3) bush(ctx, -w / 2 - 0.1, d / 2, 0.11);
  },
};

export const farmhouse: BuildingType = {
  key: "farmhouse",
  weight: 4,
  rings: [3, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    plinth(ctx, 1.15, 0.6);
    const top = floors(ctx, 1.12, 0.58, level >= 2 ? 2 : 1, 0.55);
    windows(ctx, 1.12, 0.58, 0.28, 3);
    door(ctx, 0.15, 0.29);
    hipRoof(ctx, 1.12, 0.58, top, 0.42);
    chimney(ctx, -0.3, top + 0.05, 0);
    b.box(0.4, 0.42, 0.36, nature.wood, { x: 0.38, z: -0.45 });
    b.prism(0.48, 0.26, 0.44, skin.roof2, { x: 0.38, y: 0.42, z: -0.45, ry: Math.PI / 2, tag: "roof" });
    if (level >= 1) fence(ctx, 1.1, 0.5);
    if (level >= 3) {
      flag(ctx, 0.5, top + 0.1, 0.15, 0.3);
      for (const x of [-0.4, -0.1]) flowerBox(ctx, x, 0.25, 0.29);
    }
  },
};

export const HOMES: readonly BuildingType[] = [cottage, townhouse, villa, rowhouses, cabin, farmhouse];
