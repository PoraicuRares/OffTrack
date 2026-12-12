import { describe, expect, it } from "vitest";
import { MAX_DAMAGE, MAX_LEVEL, RUIN_DAMAGE } from "@offtrack/engine";
import { Builder } from "../core/parts";
import { rndFor } from "../core/random";
import { BUILDING_TYPES, landmark, skinFor, typeFor } from "./buildings";
import { DECOR } from "./decor";
import { RUIN_STYLES, applyDamage } from "./ruins";
import { SKINS } from "./skins";

const build = (key: string, level: number, seed = 7) => {
  const type = [...BUILDING_TYPES, landmark].find((t) => t.key === key)!;
  const b = new Builder();
  type.build({ b, skin: SKINS[seed % SKINS.length]!, level, rnd: rndFor(seed, "build") });
  return b;
};

describe("building catalogue", () => {
  it("has many types, each drawable at every level within its plot", () => {
    expect(BUILDING_TYPES.length).toBeGreaterThanOrEqual(15);
    for (const type of [...BUILDING_TYPES, landmark]) {
      for (let level = 0; level <= MAX_LEVEL; level++) {
        const b = build(type.key, level);
        expect(b.parts.length, type.key).toBeGreaterThan(3);
        for (const p of b.parts) {
          expect(Number.isFinite(p.top), type.key).toBe(true);
          expect(Math.hypot(p.center.x, p.center.z), `${type.key} L${level}`).toBeLessThan(1.15);
        }
      }
    }
  });

  it("grows with its level", () => {
    for (const type of BUILDING_TYPES) {
      expect(build(type.key, MAX_LEVEL).parts.length, type.key).toBeGreaterThan(build(type.key, 0).parts.length);
    }
  });

  it("every ring has town or country types, and the centre is the landmark", () => {
    expect(typeFor(123, 0)).toBe(landmark);
    for (let ring = 1; ring <= 4; ring++) {
      const seen = new Set(Array.from({ length: 200 }, (_, s) => typeFor(s, ring).key));
      expect(seen.size, `ring ${ring}`).toBeGreaterThanOrEqual(6);
    }
    expect(typeFor(42, 2).key).toBe(typeFor(42, 2).key);
    expect(skinFor(42)).toBe(skinFor(42));
  });
});

describe("ruins", () => {
  const standing = (damage: number, seed: number) => {
    const b = build("townhouse", 2, seed);
    return applyDamage(b.parts, damage, seed);
  };

  it("has several styles and breaks a little more at every stage", () => {
    expect(RUIN_STYLES.length).toBeGreaterThanOrEqual(4);
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      let before = build("townhouse", 2, seed).parts.length;
      let debris = 0;
      for (let d = 1; d <= MAX_DAMAGE; d++) {
        const now = standing(d, seed);
        expect(now.parts.length, `seed ${seed} stage ${d}`).toBeLessThanOrEqual(before);
        expect(now.debris.parts.length).toBeGreaterThanOrEqual(debris);
        [before, debris] = [now.parts.length, now.debris.parts.length];
      }
    }
  });

  it("keeps the base, and a ruin is clearly broken", () => {
    const whole = build("townhouse", 2, 3).parts.length;
    const ruin = standing(RUIN_DAMAGE, 3);
    expect(ruin.parts.some((p) => p.tag === "base")).toBe(true);
    expect(ruin.parts.length).toBeLessThan(whole * 0.75);
  });

  it("is the same every time for the same slot", () => {
    const a = standing(12, 9);
    const b = standing(12, 9);
    expect(a.parts.map((p) => p.matrix.elements.join())).toEqual(b.parts.map((p) => p.matrix.elements.join()));
    expect(a.debris.parts.length).toBe(b.debris.parts.length);
  });
});

describe("decor catalogue", () => {
  it("builds every variant of every kind", () => {
    for (const kind of DECOR.values()) {
      for (let v = 0; v < kind.variants; v++) {
        const b = new Builder();
        kind.build(b, v);
        expect(b.parts.length, kind.key).toBeGreaterThan(0);
      }
    }
  });
});
