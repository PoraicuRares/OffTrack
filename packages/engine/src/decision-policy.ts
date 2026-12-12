import type { CityConfig } from "./city-config";
import type { Response } from "./types";

/** Says which answers to "Ai terminat?" are rewarded, and how. */
export class DecisionPolicy {
  constructor(private readonly config: CityConfig) {}

  isGoodDecision(r: Response): boolean {
    return r === "leave" || r === "calm";
  }

  leaveBonus(r: Response): number {
    return r === "leave" ? this.config.leaveBonus : 0;
  }
}
