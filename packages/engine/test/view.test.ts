import { describe, expect, it } from "vitest";
import {
  BUILDING_MODELS,
  CityViewFactory,
  HexLayout,
  SeededRandom,
  type CityState,
  type SlotView,
} from "../src";
import { cityWith, config } from "./fixtures";

const views = new CityViewFactory(config);
const view = (state: Partial<CityState> = {}) => views.create(cityWith(state));
const indices = (slots: SlotView[], ...states: SlotView["state"][]) =>
  slots.filter((s) => states.includes(s.state)).map((s) => s.index);
const ringOf = ({ q, r }: { q: number; r: number }) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));

describe("Engine — City", () => {
  it("12. Stable layout", () => {
    const state = { points: 30, buildings_total: 10 };
    const first = view(state);
    expect(view(state).slots).toEqual(first.slots);
    const ruined = indices(first.slots, "ruin");
    const builtBefore = indices(view({ buildings_total: 7 }).slots, "intact");
    expect(ruined).toHaveLength(3);
    expect(indices(first.slots, "intact")).toEqual(builtBefore);
  });
});

describe("CityViewFactory", () => {
  it("summarises the city for the web", () => {
    expect(view({ points: 20, decisions_progress: 2 })).toMatchObject({
      user_id: "u1",
      points: 20,
      buildings_total: 6,
      ruins: 2,
      decisions_progress: 2,
      health: 67,
    });
  });

  it("returns all 19 slots with a model from the list", () => {
    const { slots } = view();
    expect(slots.map((s) => s.index)).toEqual([...Array(19).keys()]);
    expect(slots.every((s) => (BUILDING_MODELS as readonly string[]).includes(s.model))).toBe(true);
    expect(indices(slots, "intact")).toHaveLength(6);
  });

  it("fills the inner rings first and never moves a building", () => {
    let previous: number[] = [];
    for (let total = 1; total <= 19; total++) {
      const { slots } = view({ buildings_total: total });
      const built = indices(slots, "intact");
      expect(built).toHaveLength(total);
      expect(built).toEqual(expect.arrayContaining(previous));
      const outermost = Math.max(...built.map((i) => ringOf(slots[i]!)));
      expect(outermost).toBe(total === 1 ? 0 : total <= 7 ? 1 : 2);
      previous = built;
    }
  });

  it("looks different for another user", () => {
    const other = views.create(cityWith({ user_id: "u2" }));
    expect(other.slots.map((s) => s.model)).not.toEqual(view().slots.map((s) => s.model));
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
