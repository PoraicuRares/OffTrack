import { City, CityConfig, CityViewFactory, type CityView } from "@offtrack/engine";

const config = new CityConfig();
const views = new CityViewFactory(config);

/** A real CityView from the engine for any size and points, so the sandbox shows exactly what users will see. */
export function fixtureView(userId: string, buildings: number, points: number): CityView {
  const total = Math.min(config.maxSlots, Math.max(1, Math.round(buildings)));
  const state = { ...City.create(userId, config).toState(), buildings_total: total };
  return views.create(City.fromState({ ...state, points: Math.min(Math.max(0, Math.round(points)), total * config.pointsPerRuin) }, config));
}
