import { City, CityConfig, CityViewFactory, MAX_SLOTS, START_BUILDINGS, type CityView } from "@offtrack/engine";

/** A friend's city as the server keeps it: only the numbers that draw it, never Reels times. */
export type FriendCity = {
  id: string;
  name: string;
  seed: string; // the island's look; the friend's own city id
  points: number;
  buildings_total: number;
  decisions_progress: number;
  streak: number;
  updated_at: string;
};

const config = new CityConfig();
const views = new CityViewFactory(config);
const int = (x: unknown, min: number, max: number): number | null =>
  typeof x === "number" && Number.isInteger(x) && x >= min && x <= max ? x : null;

/** A row from the server, checked: anything malformed is dropped, so a bad row cannot break the app. */
export function parseFriend(row: unknown): FriendCity | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const buildings = int(r.buildings_total, START_BUILDINGS, MAX_SLOTS);
  const points = buildings === null ? null : int(r.points, 0, buildings * config.pointsPerRuin);
  const progress = int(r.decisions_progress, 0, config.decisionsPerBuilding - 1);
  const streak = int(r.streak ?? 0, 0, 10_000);
  if (typeof r.user_id !== "string" || buildings === null || points === null || progress === null || streak === null) return null;
  const name = typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 24) : "Prieten";
  const seed = typeof r.seed === "string" && r.seed && r.seed !== "demo" ? r.seed.slice(0, 64) : r.user_id;
  return {
    id: r.user_id,
    name,
    seed,
    points,
    buildings_total: buildings,
    decisions_progress: progress,
    streak,
    updated_at: typeof r.updated_at === "string" ? r.updated_at : "",
  };
}

/** The friend's city, drawn by the same engine as ours. */
export function friendView(f: FriendCity): CityView {
  const start = City.create(f.seed, config).toState();
  return views.create(City.fromState({ ...start, points: f.points, buildings_total: f.buildings_total, decisions_progress: f.decisions_progress }, config));
}
