import { nature } from "../palette";
import type { BuildingType } from "../types";
import { bush, flag } from "./kit";

/** The centre of the plaza: a well that grows into a fountain, a statue and a clock tower. */
export const landmark: BuildingType = {
  key: "landmark",
  weight: 1,
  rings: [0, 0],
  build(ctx) {
    const { b, skin, level } = ctx;
    if (level === 0) {
      b.cyl(0.26, 0.28, 0.3, nature.stone, { tag: "base" }, 10);
      b.cyl(0.2, 0.2, 0.02, nature.water, { y: 0.29 }, 10);
      for (const x of [-0.24, 0.24]) b.box(0.05, 0.62, 0.05, nature.woodDark, { x, y: 0.3 });
      b.prism(0.66, 0.24, 0.42, skin.roof, { y: 0.88, ry: Math.PI / 2, tag: "roof" });
      return;
    }
    b.cyl(0.62, 0.66, 0.2, nature.stone, { tag: "base" }, 14);
    b.cyl(0.54, 0.54, 0.02, nature.water, { y: 0.19 }, 14);
    b.cyl(0.08, 0.12, 0.55, nature.stone, { y: 0.2 }, 8);
    b.cyl(0.22, 0.12, 0.08, nature.stone, { y: 0.75 }, 10);
    b.ico(0.07, nature.water, { y: 0.88 });
    if (level >= 2) {
      b.cyl(0.05, 0.06, 0.25, skin.trim, { y: 0.83 }, 6);
      b.ico(0.08, skin.trim, { y: 1.14 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        bush(ctx, Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.08);
      }
    }
    if (level >= 3) {
      b.box(0.34, 1.9, 0.34, skin.wall2, { x: 0.62, z: -0.62 });
      b.cyl(0.1, 0.1, 0.02, nature.lamp, { x: 0.62, y: 1.6, z: -0.44, rx: Math.PI / 2, glow: true, tag: "detail" }, 12);
      b.cone(0.3, 0.55, skin.roof, { x: 0.62, y: 1.9, z: -0.62, ry: Math.PI / 4, tag: "roof" }, 4);
      flag(ctx, 0.62, 2.4, -0.62, 0.3);
    }
  },
};
