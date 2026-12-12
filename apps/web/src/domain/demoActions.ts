import type { CityClient } from "../services/CityClient";

export type DemoAction = {
  key: string;
  label: string;
  /** "calm" = the good, steady buttons; "warn" = the ones that make the city drift; "plain" = reset. */
  tone: "calm" | "warn" | "plain";
  run: (client: CityClient, userId: string) => Promise<unknown>;
};

/** The stage buttons of /demo, in order (ARCHITECTURE §8 Pages). */
export const DEMO_ACTIONS: readonly DemoAction[] = [
  { key: "month", label: "Derulează o lună de doomscroll", tone: "warn", run: (c, u) => c.simulate(u, "doomscroll", 30, 15) },
  { key: "recovery", label: "Recuperare", tone: "calm", run: (c, u) => c.simulate(u, "recovery", 7, 8) },
  { key: "drift", label: "+20 min fără scop", tone: "warn", run: (c, u) => c.decision(u, "drift20") },
  { key: "leave", label: "Gata, ies", tone: "calm", run: (c, u) => c.decision(u, "leave") },
  { key: "calm", label: "Mod calm", tone: "calm", run: (c, u) => c.decision(u, "calm") },
  { key: "reset", label: "Reset", tone: "plain", run: (c, u) => c.reset(u) },
];
