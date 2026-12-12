import type { City } from "./city";
import type { CityConfig } from "./city-config";
import { SlotPlanner } from "./slot-planner";
import type { CityView } from "./types";

/** Derives what the web renders from a City; the view is never stored. */
export class CityViewFactory {
  private readonly planner: SlotPlanner;

  constructor(config: CityConfig) {
    this.planner = new SlotPlanner(config);
  }

  create(city: City): CityView {
    const { user_id, points, buildings_total, decisions_progress } = city.toState();
    return {
      user_id,
      points,
      buildings_total,
      ruins: city.ruins,
      decisions_progress,
      health: Math.round(100 * (1 - city.ruins / buildings_total)),
      slots: this.planner.plan(city, user_id),
    };
  }
}
