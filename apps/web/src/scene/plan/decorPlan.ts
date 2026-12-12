import type { CityView, SlotView } from "@busola/engine";
import { HEX_SIZE, ISLAND_FLAT, YARD } from "../config";
import { hexToWorld, ringOf, worldToHex } from "../core/hex";
import { range, rndFor, type Rnd } from "../core/random";
import { groundY } from "./island";
import { frontAngle, type Segment } from "./streets";

/** One prop to draw: a decor kind (catalog/decor.ts), its variant and where it stands. */
export type DecorItem = { kind: string; variant: number; x: number; y: number; z: number; ry: number; s: number };

export interface DecorContext {
  view: CityView;
  rings: number;
  radius: number; // island radius before the organic outline
  shape: (angle: number) => number;
  beauty: number; // 0..100: more flowers, lamps and blossom as it rises
  streets: readonly Segment[];
}

/** A rule decides where one family of props goes. Add a rule to DECOR_RULES to decorate more. */
export interface DecorRule {
  key: string;
  place(ctx: DecorContext): DecorItem[];
}

/** Each candidate needs some beauty to appear; the same seed keeps it in the same place forever. */
const needs = (rnd: Rnd, min: number, max: number) => range(rnd, min, max);
/** Rotation and size come from the position, so adding or removing other props never moves this one. */
function item(kind: string, variant: number, x: number, z: number, s = 1, y = 0): DecorItem {
  const own = rndFor(kind, Math.round(x * 100), Math.round(z * 100));
  return { kind, variant, x, y, z, ry: own() * Math.PI * 2, s: s * range(own, 0.85, 1.15) };
}

/** Woods, rocks and wild flowers on the grass the city has not reached yet. */
const countryside: DecorRule = {
  key: "countryside",
  place({ view, rings, radius, shape, beauty }) {
    const out: DecorItem[] = [];
    const step = 0.95;
    const n = Math.ceil(radius / step);
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        const rnd = rndFor(view.user_id, "wild", i, j);
        const x = i * step + range(rnd, -0.4, 0.4);
        const z = j * step + range(rnd, -0.4, 0.4);
        const u = Math.hypot(x, z) / (radius * shape(Math.atan2(z, x)));
        if (u > ISLAND_FLAT * 0.97 || ringOf(worldToHex({ x, z })) <= rings || rnd() > 0.62) continue;
        const roll = rnd();
        if (roll < 0.36) out.push(item("tree", Math.floor(rnd() * 6), x, z));
        else if (roll < 0.56) out.push(item("pine", Math.floor(rnd() * 4), x, z));
        else if (roll < 0.64) out.push(item("birch", Math.floor(rnd() * 3), x, z));
        else if (roll < 0.78) out.push(item("bush", Math.floor(rnd() * 4), x, z));
        else if (roll < 0.85) out.push(item("rock", Math.floor(rnd() * 3), x, z));
        else if (roll < 0.87) out.push(item("stump", 0, x, z));
        else if (beauty >= needs(rnd, 0, 90)) out.push(item("flowers", Math.floor(rnd() * 6), x, z));
      }
    }
    return out;
  },
};

/** Empty slots inside the city: little meadows that fill with flowers as the city gets prettier. */
const meadows: DecorRule = {
  key: "meadows",
  place({ view, rings, beauty }) {
    return view.slots
      .filter((s) => s.state === "empty" && ringOf(s) <= rings)
      .flatMap((s) => {
        const c = hexToWorld(s);
        const rnd = rndFor(view.user_id, "meadow", s.index);
        const out: DecorItem[] = [];
        for (let i = 0; i < 6; i++) {
          const a = rnd() * Math.PI * 2;
          const r = Math.sqrt(rnd()) * 0.85;
          const [x, z] = [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r];
          const [roll, need, v] = [rnd(), needs(rnd, 5, 95), rnd()];
          if (roll < 0.2 && i === 0) out.push(item(ringOf(s) >= 3 ? "haystack" : "tree", Math.floor(v * 2), x, z));
          else if (roll < 0.45) out.push(item("bush", Math.floor(v * 4), x, z));
          else if (roll < 0.55) out.push(item("rock", Math.floor(v * 3), x, z, 0.7));
          else if (beauty >= need) out.push(item("flowers", Math.floor(v * 6), x, z));
        }
        return out;
      });
  },
};

/** Gardens around standing buildings: more of them on developed buildings and in a prettier city. */
const yards: DecorRule = {
  key: "yards",
  place({ view, beauty }) {
    return view.slots
      .filter((s) => s.state === "intact" && ringOf(s) > 0)
      .flatMap((s: SlotView) => {
        const c = hexToWorld(s);
        const front = frontAngle(s);
        const rnd = rndFor(view.user_id, "yard", s.index);
        const out: DecorItem[] = [];
        for (let i = 0; i < 3 + s.level * 2; i++) {
          // Angles measured like frontAngle (from +z); keep the door side clear.
          const a = front + Math.PI * range(rnd, 0.3, 1.7);
          const r = range(rnd, YARD.inner, YARD.outer);
          const [x, z] = [c.x + Math.sin(a) * r, c.z + Math.cos(a) * r];
          const roll = rnd();
          const need = needs(rnd, 0, 100) - s.level * 12;
          const v = rnd();
          if (beauty < need || s.damage > 0) continue;
          if (roll < 0.35) out.push(item("flowers", Math.floor(v * 6), x, z, 0.8));
          else if (roll < 0.55) out.push(item("bush", Math.floor(v * 4), x, z, 0.85));
          else if (roll < 0.68) out.push({ ...item("flowerbed", Math.floor(v * 4), x, z, 0.7), ry: a });
          else if (roll < 0.8 && s.level >= 2) out.push(item("blossom", Math.floor(v * 3), x, z, 0.55));
          else if (roll < 0.9) out.push(item("barrel", Math.floor(v * 2), x, z, 0.9));
          else out.push({ ...item("bench", 0, x, z, 0.9), ry: a + Math.PI });
        }
        return out;
      });
  },
};

/** Lamps and flower beds along the streets. */
const streetside: DecorRule = {
  key: "streetside",
  place({ view, streets, beauty }) {
    return streets.flatMap((seg, i) => {
      const rnd = rndFor(view.user_id, "street", Math.round(seg.a.x * 10), Math.round(seg.a.z * 10), Math.round(seg.b.x * 10), Math.round(seg.b.z * 10));
      const [dx, dz] = [seg.b.x - seg.a.x, seg.b.z - seg.a.z];
      const len = Math.hypot(dx, dz);
      const [nx, nz] = [-dz / len, dx / len];
      const side = rnd() < 0.5 ? 1 : -1;
      const mx = (seg.a.x + seg.b.x) / 2;
      const mz = (seg.a.z + seg.b.z) / 2;
      const out: DecorItem[] = [];
      if (beauty >= needs(rnd, -20, 90) && i % 2 === 0) out.push(item("lamp", 0, mx + nx * 0.24 * side, mz + nz * 0.24 * side));
      if (beauty >= needs(rnd, 40, 100)) {
        out.push({ ...item("flowerbed", Math.floor(rnd() * 4), mx - nx * 0.25 * side, mz - nz * 0.25 * side, 0.7), ry: Math.atan2(dx, dz) + Math.PI / 2 });
      }
      return out;
    });
  },
};

/** Lamps and benches around the central plaza. */
const plaza: DecorRule = {
  key: "plaza",
  place({ view, beauty }) {
    const rnd = rndFor(view.user_id, "plaza");
    return Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const out: DecorItem[] = [];
      if (beauty >= needs(rnd, -10, 70)) out.push(item("lamp", 0, Math.cos(a) * HEX_SIZE * 0.86, Math.sin(a) * HEX_SIZE * 0.86));
      if (beauty >= needs(rnd, 20, 90)) out.push({ ...item("bench", 0, Math.cos(a) * HEX_SIZE * 0.7, Math.sin(a) * HEX_SIZE * 0.7), ry: Math.PI / 2 - a });
      return out;
    }).flat();
  },
};

/** Reeds and rocks on the beach. */
const shore: DecorRule = {
  key: "shore",
  place({ view, radius, shape }) {
    const rnd = rndFor(view.user_id, "shore");
    const count = Math.round(radius * 4);
    const out: DecorItem[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + range(rnd, -0.05, 0.05);
      const u = range(rnd, 0.93, 0.985);
      const r = u * radius * shape(a);
      const kind = rnd() < 0.6 ? "reeds" : "rock";
      if (rnd() < 0.55) out.push(item(kind, Math.floor(rnd() * 3), Math.cos(a) * r, Math.sin(a) * r, kind === "rock" ? 0.8 : 1, groundY(u)));
    }
    return out;
  },
};

export const DECOR_RULES: readonly DecorRule[] = [countryside, meadows, yards, streetside, plaza, shore];

export const planDecor = (ctx: DecorContext, rules: readonly DecorRule[] = DECOR_RULES): DecorItem[] =>
  rules.flatMap((r) => r.place(ctx));
