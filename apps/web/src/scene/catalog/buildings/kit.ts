import type { Place } from "../../core/parts";
import { pick, range } from "../../core/random";
import { nature } from "../palette";
import type { BuildContext } from "../types";

/** Reusable pieces every building type draws with. Front = +z, footprint centred on the origin. */

/** Stone plinth the building stands on (stays when it is ruined). */
export function plinth({ b }: BuildContext, w: number, d: number, place: Place = {}): void {
  b.box(w + 0.1, 0.08, d + 0.1, nature.stoneDark, { ...place, tag: "base" });
}

/** Stacked floors; returns the height of the top of the last one. */
export function floors(
  { b, skin }: BuildContext,
  w: number,
  d: number,
  count: number,
  floorH = 0.55,
  place: Place = {},
): number {
  for (let i = 0; i < count; i++) {
    b.box(w, floorH, d, i % 2 ? skin.wall2 : skin.wall, { ...place, y: (place.y ?? 0) + 0.08 + i * floorH });
    if (i > 0) b.box(w + 0.04, 0.04, d + 0.04, skin.trim, { ...place, y: (place.y ?? 0) + 0.08 + i * floorH, tag: "detail" });
  }
  return (place.y ?? 0) + 0.08 + count * floorH;
}

/** Gable roof with overhang; `across` turns the ridge to run left-right. */
export function gable(
  { b, skin }: BuildContext,
  w: number,
  d: number,
  y: number,
  h = 0.45,
  across = false,
  place: Place = {},
): void {
  const [rw, rd] = across ? [d + 0.14, w + 0.14] : [w + 0.14, d + 0.14];
  b.prism(rw, h, rd, skin.roof, { ...place, y, ry: (place.ry ?? 0) + (across ? Math.PI / 2 : 0), tag: "roof" });
  b.box(across ? w + 0.16 : 0.06, 0.05, across ? 0.06 : d + 0.16, skin.roof2, { ...place, y: y + h - 0.03, tag: "roof" });
}

/** Hip roof with overhang. */
export function hipRoof({ b, skin }: BuildContext, w: number, d: number, y: number, h = 0.4, place: Place = {}): void {
  b.hip(w + 0.16, h, d + 0.16, skin.roof, { ...place, y, tag: "roof" });
}

/** A row of windows on the front and back faces, plus one on each side if `sides`. */
export function windows(
  { b, skin }: BuildContext,
  w: number,
  d: number,
  y: number,
  count: number,
  sides = false,
  place: Place = {},
): void {
  const put = (x: number, z: number, ry: number) =>
    b.at({ ...place, x: (place.x ?? 0) + x, y, z: (place.z ?? 0) + z, ry }, () => {
      b.box(0.16, 0.2, 0.03, skin.window, { tag: "detail" });
      b.box(0.2, 0.03, 0.05, skin.trim, { y: -0.02, tag: "detail" });
    });
  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0 : -w / 2 + ((i + 0.5) * w) / count;
    put(x, d / 2 + 0.005, 0);
    put(x, -d / 2 - 0.005, Math.PI);
  }
  if (sides) {
    put(w / 2 + 0.005, 0, Math.PI / 2);
    put(-w / 2 - 0.005, 0, -Math.PI / 2);
  }
}

export function door({ b, skin }: BuildContext, x: number, z: number, place: Place = {}): void {
  b.at({ ...place, x: (place.x ?? 0) + x, z: (place.z ?? 0) + z }, () => {
    b.box(0.2, 0.34, 0.04, skin.door, { y: 0.08, tag: "detail" });
    b.box(0.26, 0.04, 0.06, skin.trim, { y: 0.42, tag: "detail" });
  });
}

export function chimney({ b }: BuildContext, x: number, y: number, z: number): void {
  b.box(0.14, 0.38, 0.14, nature.stone, { x, y, z, tag: "roof" });
  b.box(0.18, 0.05, 0.18, nature.stoneDark, { x, y: y + 0.38, z, tag: "roof" });
}

/** Flower box under a window (level ≥ 1 houses get these). */
export function flowerBox(ctx: BuildContext, x: number, y: number, z: number, ry = 0): void {
  const { b, rnd } = ctx;
  b.at({ x, y, z, ry }, () => {
    b.box(0.22, 0.06, 0.08, nature.woodDark, { z: 0.04, tag: "detail" });
    for (let i = 0; i < 3; i++) {
      b.ico(0.035, pick(nature.flowers, rnd), { x: -0.07 + i * 0.07, y: 0.08, z: 0.05, tag: "detail" });
    }
  });
}

/** Striped awning over the front. */
export function awning({ b, skin }: BuildContext, w: number, y: number, z: number, stripes = 5): void {
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    b.box(sw, 0.04, 0.32, i % 2 ? skin.trim : skin.accent, {
      x: -w / 2 + sw * (i + 0.5),
      y,
      z: z + 0.14,
      rx: 0.35,
      tag: "detail",
    });
  }
}

/** Little flag on a pole. */
export function flag({ b, skin }: BuildContext, x: number, y: number, z: number, h = 0.45): void {
  b.cyl(0.015, 0.015, h, nature.woodDark, { x, y, z, tag: "roof" }, 5);
  b.box(0.2, 0.12, 0.015, skin.accent, { x: x + 0.1, y: y + h - 0.13, z, tag: "roof" });
}

/** Porch roof on two posts in front of the door. */
export function porch({ b, skin }: BuildContext, w: number, z: number, y = 0.5): void {
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) b.box(0.04, y, 0.04, skin.trim, { x, y: 0.08, z: z + 0.22, tag: "detail" });
  b.box(w + 0.06, 0.05, 0.3, skin.roof2, { y: y + 0.08, z: z + 0.12, rx: -0.15, tag: "detail" });
}

/** Low picket fence along the front edge of the footprint. */
export function fence({ b, skin }: BuildContext, w: number, z: number): void {
  const n = Math.max(3, Math.round(w / 0.12));
  for (let i = 0; i < n; i++) b.box(0.03, 0.14, 0.03, skin.trim, { x: -w / 2 + (i * w) / (n - 1), z, tag: "detail" });
  b.box(w, 0.025, 0.02, skin.trim, { y: 0.09, z, tag: "detail" });
}

/** Round bush or small flower bed (used by yards and gardens). */
export function bush({ b, rnd }: BuildContext, x: number, z: number, r = 0.12): void {
  b.ico(r, pick(nature.leaf, rnd), { x, y: r * 0.8, z, tag: "detail" });
  if (rnd() < 0.5) b.ico(r * 0.3, pick(nature.flowers, rnd), { x: x + r * 0.5, y: r * 1.3, z, tag: "detail" });
}

/** Small random size jitter, so two buildings of the same type never look identical. */
export const jitter = (ctx: BuildContext, base: number, spread = 0.08) => base * range(ctx.rnd, 1 - spread, 1 + spread);
