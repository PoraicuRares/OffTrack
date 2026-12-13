import { describe, expect, it } from "vitest";
import {
  CityViewFactory,
  MAX_DAMAGE,
  MAX_LEVEL,
  MAX_SLOTS,
  RUIN_DAMAGE,
  HexLayout,
  SeededRandom,
  type CityState,
  type SlotView,
} from "..";
import { cityWith, config } from "./fixtures";

const views = new CityViewFactory(config);
const view = (state: Partial<CityState> = {}) => views.create(cityWith(state));
const indices = (slots: SlotView[], ...states: SlotView["state"][]) =>
  slots.filter((s) => states.includes(s.state)).map((s) => s.index);
const ringOf = ({ q, r }: { q: number; r: number }) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

describe("Engine — City", () => {
  it("12. Stable layout", () => {
    const state = { points: 45, buildings_total: 10 };
    const first = view(state);
    expect(view(state).slots).toEqual(first.slots);
    const ruined = indices(first.slots, "ruin");
    // The three oldest houses; the plaza (ring 0) is still standing.
    const houses = view({ buildings_total: 4 }).slots.filter((s) => ringOf(s) > 0);
    expect(ruined).toEqual(indices(houses, "intact"));
    // A new building stands and the ruins stay where they were.
    const grown = view({ points: 45, buildings_total: 11 }).slots;
    expect(indices(grown, "ruin")).toEqual(ruined);
    expect(indices(grown, "intact")).toHaveLength(8);
  });
});

describe("CityViewFactory", () => {
  it("summarises the city for the web", () => {
    expect(view({ points: 30, decisions_progress: 2 })).toMatchObject({
      user_id: "u1",
      points: 30,
      buildings_total: 6,
      ruins: 2,
      decisions_progress: 2,
      health: 67,
    });
  });

  it("returns every slot with a stable seed", () => {
    const { slots } = view();
    expect(slots.map((s) => s.index)).toEqual([...Array(MAX_SLOTS).keys()]);
    expect(slots.every((s) => Number.isInteger(s.seed) && s.seed >= 0)).toBe(true);
    expect(view().slots.map((s) => s.seed)).toEqual(slots.map((s) => s.seed));
    expect(indices(slots, "intact")).toHaveLength(6);
  });

  it("fills the inner rings first and never moves a building", () => {
    const ringLimits = [1, 7, 19, 37, 61];
    let previous: number[] = [];
    for (let total = 1; total <= MAX_SLOTS; total++) {
      const { slots } = view({ buildings_total: total });
      const built = indices(slots, "intact");
      expect(built).toHaveLength(total);
      expect(built).toEqual(expect.arrayContaining(previous));
      const outermost = Math.max(...built.map((i) => ringOf(slots[i]!)));
      expect(outermost).toBe(ringLimits.findIndex((limit) => total <= limit));
      previous = built;
    }
  });

  it("looks different for another user", () => {
    const other = views.create(cityWith({ user_id: "u2" }));
    expect(other.slots.map((s) => s.seed)).not.toEqual(view().slots.map((s) => s.seed));
  });
});

describe("SlotPlanner — development and damage", () => {
  it("older buildings develop as the city grows, up to MAX_LEVEL", () => {
    const small = view({ buildings_total: 6 }).slots;
    const big = view({ buildings_total: 40 }).slots;
    const levels = (slots: SlotView[]) => slots.filter((s) => s.state !== "empty").map((s) => s.level);
    expect(Math.max(...levels(small))).toBe(1);
    expect(Math.max(...levels(big))).toBe(MAX_LEVEL);
    expect(Math.min(...levels(big))).toBe(0);
    for (const s of small.filter((x) => x.state !== "empty")) {
      expect(big[s.index]!.level).toBeGreaterThanOrEqual(s.level);
    }
  });

  it("the next building to fall cracks with every point, the others stay untouched", () => {
    const cracked = (points: number) =>
      view({ points, buildings_total: 10 }).slots.filter((s) => s.state === "intact" && s.damage > 0);
    expect(cracked(0)).toHaveLength(0);
    expect(cracked(3).map((s) => s.damage)).toEqual([2]);
    expect(cracked(44).map((s) => s.damage)).toEqual([RUIN_DAMAGE - 1]);
    const ruinedNow = indices(view({ points: 44, buildings_total: 10 }).slots, "ruin");
    const ruinedNext = indices(view({ points: 45, buildings_total: 10 }).slots, "ruin");
    expect(ruinedNext.filter((i) => !ruinedNow.includes(i))).toEqual([cracked(44)[0]!.index]);
  });

  it("ruins have random but fixed stages between RUIN_DAMAGE and MAX_DAMAGE", () => {
    const ruins = view({ points: 90, buildings_total: 20 }).slots.filter((s) => s.state === "ruin");
    expect(ruins).toHaveLength(6);
    expect(ruins.every((s) => s.damage >= RUIN_DAMAGE && s.damage <= MAX_DAMAGE)).toBe(true);
    expect(new Set(ruins.map((s) => s.damage)).size).toBeGreaterThan(1);
    const again = view({ points: 90, buildings_total: 20 }).slots.filter((s) => s.state === "ruin");
    expect(again.map((s) => s.damage)).toEqual(ruins.map((s) => s.damage));
  });
});

describe("HexLayout", () => {
  it("lists the centre, then ring 1, then ring 2", () => {
    const coords = new HexLayout().slotCoords(19);
    expect(coords.map(ringOf)).toEqual([0, ...Array(6).fill(1), ...Array(12).fill(2)]);
    expect(new Set(coords.map((c) => `${c.q},${c.r}`)).size).toBe(19);
    expect(coords[1]).toEqual({ q: -1, r: 1 });
  });
});

describe("SeededRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    const draw = (seed: string | number) => {
      const rng = new SeededRandom(seed);
      return [rng.next(), rng.next(), rng.next()];
    };
    expect(draw("demo")).toEqual(draw("demo"));
    expect(draw(1)).not.toEqual(draw(2));
    expect(draw(7).every((n) => n >= 0 && n < 1)).toBe(true);
  });
});
