import {
  DAY_START_HOUR,
  DECISIONS_PER_BUILDING,
  LEAVE_BONUS,
  LEVEL_EVERY,
  MAX_DAMAGE,
  MAX_LEVEL,
  MAX_SLOTS,
  MIN_PER_POINT_DAY,
  MIN_PER_POINT_NIGHT,
  POINTS_PER_RUIN,
  RUIN_DAMAGE,
  START_BUILDINGS,
  TZ,
} from "./constants";

/** The city rule numbers (§5) as one value, so tests can override them. */
export class CityConfig {
  readonly startBuildings: number = START_BUILDINGS;
  readonly maxSlots: number = MAX_SLOTS;
  readonly minPerPointDay: number = MIN_PER_POINT_DAY;
  readonly minPerPointNight: number = MIN_PER_POINT_NIGHT;
  readonly leaveBonus: number = LEAVE_BONUS;
  readonly pointsPerRuin: number = POINTS_PER_RUIN;
  readonly decisionsPerBuilding: number = DECISIONS_PER_BUILDING;
  readonly dayStartHour: number = DAY_START_HOUR;
  readonly tz: string = TZ;
  readonly maxDamage: number = MAX_DAMAGE;
  readonly ruinDamage: number = RUIN_DAMAGE;
  readonly maxLevel: number = MAX_LEVEL;
  readonly levelEvery: number = LEVEL_EVERY;

  constructor(overrides: Partial<CityConfig> = {}) {
    Object.assign(this, overrides);
    Object.freeze(this);
  }
}
