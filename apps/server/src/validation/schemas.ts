import type { CityState, SessionSummary } from "@busola/engine";
import { z } from "zod";
import type { User } from "../ports/user-repository";

const MAX_DATE_MS = 8.64e15;
const timestamp = z.number().int().nonnegative().max(MAX_DATE_MS);
const seconds = z.number().nonnegative();
const count = z.number().int().nonnegative();

export const sessionSummarySchema = z
  .object({
    session_id: z.guid(),
    user_id: z.string().min(1),
    app: z.literal("instagram"),
    started_at: timestamp,
    updated_at: timestamp,
    ended: z.boolean(),
    entry_source: z.enum(["notification", "link", "launcher"]),
    intent: z.enum(["message", "link", "none"]),
    on_purpose_sec: seconds,
    aimless_sec: seconds,
    night_aimless_sec: seconds,
    drifted: z.boolean(),
    response: z.enum(["leave", "snooze10", "calm"]).nullable(),
  })
  .refine((s) => s.night_aimless_sec <= s.aimless_sec, {
    path: ["night_aimless_sec"],
    message: "cannot exceed aimless_sec",
  }) satisfies z.ZodType<SessionSummary>;

export const createUserSchema = z.object({ display_name: z.string().trim().min(1).max(40) });

const userSchema = z.object({ user_id: z.string(), display_name: z.string() }) satisfies z.ZodType<User>;

const cityStateSchema = z.object({
  user_id: z.string(),
  points: count,
  buildings_total: count,
  decisions_progress: count,
  last_rollover_day: z.string(),
  applied: z.record(z.string(), z.object({ points: count, decision_counted: z.boolean() })),
}) satisfies z.ZodType<CityState>;

/** Shape of data/db.json. */
export const databaseSchema = z.object({
  users: z.array(userSchema),
  cities: z.array(cityStateSchema),
  sessions: z.array(sessionSummarySchema),
});

const userId = z.string().min(1);

export const simulateSchema = z.object({
  user_id: userId,
  profile: z.enum(["doomscroll", "recovery"]),
  days: z.number().int().min(1).max(365).default(30),
  duration_sec: z.number().positive().max(600).default(15),
});

export const decisionSchema = z.object({ user_id: userId, kind: z.enum(["drift20", "leave", "calm"]) });

export const resetSchema = z.object({ user_id: userId });
