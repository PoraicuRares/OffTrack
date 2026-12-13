import * as THREE from "three";
import { MAX_DAMAGE, RUIN_DAMAGE } from "@offtrack/engine";
import { Builder, colour, placeMatrix, type Part } from "../core/parts";
import { pick, pickWeighted, range, rndFor, type Rnd } from "../core/random";
import { nature, ruin } from "./palette";
import type { RuinContext, RuinStyle } from "./types";

/**
 * Shared steps the ruin styles combine. Every random choice is tied to the slot and the part, never to
 * the damage, so a higher stage removes the same parts as the lower one plus a few more.
 */

/** Removes about `share` of the breakable parts, highest first with some randomness. Base parts stay. */
function knockDown(ctx: RuinContext, parts: Part[], share: number, order: (p: Part) => number = (p) => p.top): Part[] {
  const breakable = parts.filter((p) => p.tag !== "base");
  const count = share <= 0 ? 0 : Math.ceil(breakable.length * Math.min(1, share));
  const gone = new Set(
    breakable
      .map((p) => ({ p, key: order(p) + ctx.rand("drop", ctx.id(p))() * 0.6 }))
      .sort((a, b) => b.key - a.key)
      .slice(0, count)
      .map((x) => x.p),
  );
  return parts.filter((p) => !gone.has(p));
}

/** Rotates each part a little around its own base, so what stands looks cracked and bent. */
function bend(ctx: RuinContext, parts: Part[], amount: number): Part[] {
  if (amount <= 0) return parts;
  return parts.map((p) => {
    if (p.tag === "base") return p;
    const rnd = ctx.rand("bend", ctx.id(p));
    const pivot = new THREE.Vector3(p.center.x, p.bottom, p.center.z);
    const turn = placeMatrix({ rx: range(rnd, -1, 1) * amount, rz: range(rnd, -1, 1) * amount });
    const m = new THREE.Matrix4()
      .makeTranslation(pivot)
      .multiply(turn)
      .multiply(new THREE.Matrix4().makeTranslation(pivot.clone().negate()));
    return { ...p, matrix: m.multiply(p.matrix) };
  });
}

/** Blends colours towards `to` (soot, moss, dust); roofs and details take more. */
function stain(parts: Part[], to: string, amount: number): Part[] {
  if (amount <= 0) return parts;
  const target = colour(to);
  const k = Math.min(1, amount);
  return parts.map((p) => ({ ...p, color: p.color.clone().lerp(target, k * (p.tag === "body" ? 0.7 : 1)) }));
}

/** Squashes the building towards the ground and leans it. */
function slump(ctx: RuinContext, parts: Part[], squash: number, lean: number): Part[] {
  const rnd = ctx.rand("slump");
  const m = placeMatrix({ sy: 1 - squash, rz: lean * (rnd() < 0.5 ? -1 : 1), rx: lean * range(rnd, -0.5, 0.5) });
  return parts.map((p) => (p.tag === "base" ? p : { ...p, matrix: m.clone().multiply(p.matrix) }));
}

/** Scattered blocks around the footprint; the first n are the same at every stage. */
function rubble(ctx: RuinContext, count: number, colours: readonly string[], spread = 0.62): void {
  const rnd = ctx.rand("rubble");
  for (let i = 0; i < count; i++) {
    const s = range(rnd, 0.06, 0.18);
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * spread;
    ctx.debris.box(s, s * 0.7, s * range(rnd, 0.8, 1.4), pick(colours, rnd), {
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      ry: rnd() * Math.PI,
      rx: range(rnd, -0.4, 0.4),
      tag: "detail",
    });
  }
}

/** Colours of the walls, so the rubble matches the building. */
function wallColours(parts: Part[]): string[] {
  const walls = parts.filter((p) => p.tag === "body").map((p) => `#${p.color.getHexString()}`);
  return [...walls.slice(0, 4), ...ruin.rubble];
}

const crumble: RuinStyle = {
  key: "crumble",
  weight: 3,
  apply(ctx) {
    const { parts, t } = ctx;
    rubble(ctx, Math.round(2 + t * 16), wallColours(parts));
    return stain(bend(ctx, knockDown(ctx, parts, 0.95 * t ** 1.1), 0.22 * t), ruin.dust, 0.25 * t);
  },
};

const burnt: RuinStyle = {
  key: "burnt",
  weight: 2,
  apply(ctx) {
    const { parts, t, debris } = ctx;
    rubble(ctx, Math.round(1 + t * 10), [ruin.char, ruin.soot, ...ruin.rubble]);
    const beams = ctx.rand("beams");
    for (let i = 0; i < Math.round(t * 5); i++) {
      debris.box(0.05, range(beams, 0.3, 0.7), 0.05, ruin.char, {
        x: range(beams, -0.4, 0.4),
        z: range(beams, -0.35, 0.35),
        rz: range(beams, -0.9, 0.9),
        tag: "detail",
      });
    }
    const roofsFirst = (p: Part) => p.top + (p.tag === "roof" ? 3 : 0);
    return stain(knockDown(ctx, parts, 0.9 * t ** 1.2, roofsFirst), ruin.soot, 0.15 + 0.75 * t);
  },
};

const collapsed: RuinStyle = {
  key: "collapsed",
  weight: 2,
  apply(ctx) {
    const { parts, t } = ctx;
    rubble(ctx, Math.round(3 + t * 12), wallColours(parts), 0.75);
    return slump(ctx, knockDown(ctx, parts, 0.75 * t ** 1.4), 0.7 * t, 0.35 * t);
  },
};

const overgrown: RuinStyle = {
  key: "overgrown",
  weight: 1.5,
  apply(ctx) {
    const { parts, t, debris } = ctx;
    rubble(ctx, Math.round(1 + t * 8), wallColours(parts));
    const green = ctx.rand("green");
    for (let i = 0; i < Math.round(2 + t * 9); i++) {
      const s = range(green, 0.07, 0.17);
      debris.ico(s, pick(nature.leaf, green), {
        x: range(green, -0.55, 0.55),
        y: s * 0.6 + green() * 0.4 * t,
        z: range(green, -0.5, 0.5),
        tag: "detail",
      });
    }
    return stain(bend(ctx, knockDown(ctx, parts, 0.85 * t ** 1.1), 0.12 * t), ruin.moss, 0.45 * t);
  },
};

const split: RuinStyle = {
  key: "split",
  weight: 1.5,
  apply(ctx) {
    const { parts, t } = ctx;
    const side = ctx.rand("side")() < 0.5 ? 1 : -1;
    rubble(ctx, Math.round(2 + t * 12), wallColours(parts));
    const cut = 0.7 - 1.4 * t;
    const standing = parts.filter((p) => p.tag === "base" || p.center.x * side < cut);
    return stain(bend(ctx, knockDown(ctx, standing, 0.5 * t), 0.18 * t), ruin.dust, 0.2 * t);
  },
};

/** Ways a building breaks; every slot picks one from its seed. Add a style here to use it. */
export const RUIN_STYLES: readonly RuinStyle[] = [crumble, burnt, collapsed, overgrown, split];

export const ruinStyleFor = (seed: number): RuinStyle => pickWeighted(RUIN_STYLES, rndFor(seed, "ruin-style"));

/** How broken a building looks (0..1). Cracks stay light and ruins start heavy, so the fall itself shows. */
function breakage(damage: number): number {
  if (damage < RUIN_DAMAGE) return (0.5 * damage) / MAX_DAMAGE;
  return Math.min(1, 0.85 + (0.15 * (damage - RUIN_DAMAGE)) / (MAX_DAMAGE - RUIN_DAMAGE));
}

/** The standing parts of a building at `damage` (0..MAX_DAMAGE) plus the debris around it. */
export function applyDamage(parts: Part[], damage: number, seed: number): { parts: Part[]; debris: Builder } {
  const debris = new Builder();
  if (damage <= 0) return { parts, debris };
  const ids = new Map(parts.map((p, i) => [p, i]));
  const ctx = {
    parts,
    t: breakage(damage),
    rand: (...keys: (string | number)[]): Rnd => rndFor(seed, ...keys),
    id: (p: Part) => ids.get(p) ?? -1,
    debris,
  };
  return { parts: ruinStyleFor(seed).apply(ctx), debris };
}
