import { nature } from "../palette";
import type { BuildingType } from "../types";
import { bush, door, flag, floors, gable, hipRoof, plinth, windows } from "./kit";

export const chapel: BuildingType = {
  key: "chapel",
  weight: 1.4,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level } = ctx;
    plinth(ctx, 0.62, 1.05);
    const top = floors(ctx, 0.6, 0.85, 1, 0.75, { z: -0.12 });
    gable(ctx, 0.6, 0.85, top, 0.5, false, { z: -0.12 });
    windows(ctx, 0.6, 0.85, 0.4, 0, true, { z: -0.12 });
    const spire = 1.25 + level * 0.18;
    b.box(0.32, spire, 0.32, skin.wall2, { y: 0.08, z: 0.38 });
    b.cone(0.26, 0.5 + level * 0.06, skin.roof, { y: spire + 0.08, z: 0.38, ry: Math.PI / 4, tag: "roof" }, 4);
    b.cyl(0.07, 0.07, 0.02, nature.lamp, { y: spire - 0.25, z: 0.54, rx: Math.PI / 2, glow: true, tag: "detail" }, 10);
    door(ctx, 0, 0.54);
    if (level >= 1) b.box(0.03, 0.18, 0.03, skin.accent, { y: spire + 0.6 + level * 0.06, z: 0.38, tag: "roof" });
    if (level >= 2) {
      floors(ctx, 0.3, 0.36, 1, 0.5, { x: 0.42, z: -0.25 });
      b.prism(0.38, 0.24, 0.44, skin.roof2, { x: 0.42, y: 0.58, z: -0.25, tag: "roof" });
    }
    if (level >= 3) for (const x of [-0.32, 0.32]) bush(ctx, x, 0.6, 0.09);
  },
};

export const tower: BuildingType = {
  key: "tower",
  weight: 1.2,
  rings: [1, 4],
  build(ctx) {
    const { b, skin, level } = ctx;
    const h = 1.15 + level * 0.22;
    b.cyl(0.46, 0.5, 0.1, nature.stoneDark, { tag: "base" }, 10);
    b.cyl(0.38, 0.42, h, nature.stone, {}, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.box(0.1, 0.1, 0.08, nature.stone, { x: Math.cos(a) * 0.4, y: h, z: Math.sin(a) * 0.4, ry: -a, tag: "roof" });
    }
    b.cone(0.46, 0.6, skin.roof, { y: h + 0.1, tag: "roof" }, 10);
    for (let y = 0.4; y < h - 0.2; y += 0.42) {
      b.box(0.1, 0.18, 0.03, skin.window, { y, z: 0.41, tag: "detail" });
      b.box(0.1, 0.18, 0.03, skin.window, { y: y + 0.2, x: 0.41, ry: Math.PI / 2, tag: "detail" });
    }
    door(ctx, 0, 0.4);
    if (level >= 1) flag(ctx, 0, h + 0.6, 0, 0.4);
  },
};

export const hall: BuildingType = {
  key: "hall",
  weight: 1,
  rings: [1, 2],
  build(ctx) {
    const { b, skin, level } = ctx;
    b.box(1.2, 0.1, 0.95, nature.stoneDark, { tag: "base" });
    b.box(0.7, 0.05, 0.16, nature.stone, { y: 0.1, z: 0.43, tag: "base" });
    const top = floors(ctx, 1.08, 0.58, level >= 2 ? 2 : 1, 0.72, { z: -0.12, y: 0.02 });
    windows(ctx, 1.08, 0.58, 0.38, 4, true, { z: -0.12 });
    for (let i = 0; i < 4; i++) b.cyl(0.045, 0.05, top - 0.1, skin.trim, { x: -0.36 + i * 0.24, y: 0.1, z: 0.3 }, 8);
    b.prism(1.0, 0.24, 0.36, skin.trim, { y: top, z: 0.24, tag: "roof" });
    b.box(1.0, 0.06, 0.36, skin.trim, { y: top - 0.06, z: 0.24, tag: "roof" });
    hipRoof(ctx, 1.08, 0.58, top, 0.3, { z: -0.12 });
    door(ctx, 0, 0.17);
    if (level >= 3) {
      b.dome(0.24, skin.roof, { y: top + 0.25, z: -0.12, tag: "roof" });
      flag(ctx, 0, top + 0.48, -0.12, 0.3);
    }
  },
};

export const school: BuildingType = {
  key: "school",
  weight: 1.2,
  rings: [1, 3],
  build(ctx) {
    const { b, skin, level } = ctx;
    plinth(ctx, 1.12, 0.55);
    const top = floors(ctx, 1.1, 0.52, level >= 2 ? 2 : 1, 0.56);
    windows(ctx, 1.1, 0.52, 0.28, 4, true);
    if (level >= 2) windows(ctx, 1.1, 0.52, 0.84, 4);
    door(ctx, 0, 0.26);
    gable(ctx, 1.1, 0.52, top, 0.36, true);
    b.box(0.2, 0.22, 0.2, skin.trim, { y: top + 0.24, tag: "roof" });
    b.cone(0.18, 0.24, skin.roof2, { y: top + 0.46, ry: Math.PI / 4, tag: "roof" }, 4);
    b.ico(0.05, skin.accent, { y: top + 0.33, tag: "roof" });
    if (level >= 1) flag(ctx, 0.62, 0.08, 0.38, 0.6);
    if (level >= 3) for (const x of [-0.4, 0.4]) bush(ctx, x, 0.4, 0.1);
  },
};

export const CIVIC: readonly BuildingType[] = [chapel, tower, hall, school];
