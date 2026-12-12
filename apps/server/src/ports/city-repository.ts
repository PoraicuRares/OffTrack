import type { CityState } from "@busola/engine";

export interface CityRepository {
  get(userId: string): CityState | undefined;
  save(state: CityState): void;
}
