import type { CityState, DayBoundary, SessionSummary } from "@busola/engine";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { CityRepository } from "../ports/city-repository";
import type { SessionRepository } from "../ports/session-repository";
import type { User, UserRepository } from "../ports/user-repository";
import { databaseSchema } from "../validation/schemas";
import { logger } from "./logger";

const SAVE_DELAY_MS = 500;

/** Keeps everything in memory and mirrors it to one JSON file, debounced. */
export class JsonFileStore {
  private readonly userMap = new Map<string, User>();
  private readonly cityMap = new Map<string, CityState>();
  private readonly sessionMap = new Map<string, SessionSummary>();
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly path: string,
    private readonly days: DayBoundary,
  ) {
    this.load();
  }

  readonly users: UserRepository = {
    create: (user) => this.put(this.userMap, user.user_id, user),
    get: (id) => this.userMap.get(id),
  };

  readonly cities: CityRepository = {
    get: (userId) => this.cityMap.get(userId),
    save: (state) => this.put(this.cityMap, state.user_id, state),
  };

  readonly sessions: SessionRepository = {
    upsert: (s) => this.put(this.sessionMap, `${s.user_id}/${s.session_id}`, s),
    listByDay: (userId, dayKey) =>
      [...this.sessionMap.values()]
        .filter((s) => s.user_id === userId && this.days.dayKey(s.started_at) === dayKey)
        .sort((a, b) => a.started_at - b.started_at),
  };

  /** Writes pending changes now (also used on shutdown). */
  flush(): void {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    const data = {
      users: [...this.userMap.values()],
      cities: [...this.cityMap.values()],
      sessions: [...this.sessionMap.values()],
    };
    try {
      mkdirSync(dirname(this.path), { recursive: true });
      // Write aside and rename, so a crash cannot leave a half-written database.
      writeFileSync(`${this.path}.tmp`, JSON.stringify(data));
      renameSync(`${this.path}.tmp`, this.path);
    } catch (error) {
      logger.error(`could not save ${this.path}`, error);
    }
  }

  private put<T>(map: Map<string, T>, key: string, value: T): void {
    map.set(key, value);
    this.timer ??= setTimeout(() => this.flush(), SAVE_DELAY_MS);
  }

  private load(): void {
    if (!existsSync(this.path)) return;
    const data = databaseSchema.parse(JSON.parse(readFileSync(this.path, "utf8")));
    for (const user of data.users) this.userMap.set(user.user_id, user);
    for (const city of data.cities) this.cityMap.set(city.user_id, city);
    for (const s of data.sessions) this.sessionMap.set(`${s.user_id}/${s.session_id}`, s);
  }
}
