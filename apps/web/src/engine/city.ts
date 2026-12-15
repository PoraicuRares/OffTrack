import type { CityConfig } from "./city-config";
import { DayBoundary } from "./day-boundary";
import { DecisionPolicy } from "./decision-policy";
import { DomainError } from "./errors";
import { PointsPolicy } from "./points-policy";
import type { CityState, SessionSummary } from "./types";

type AppliedEntry = { points: number; decision_counted: boolean };
type CoreState = Omit<CityState, "applied">;
type TrieNode = { children?: (TrieNode | undefined)[]; leaf?: Record<string, AppliedEntry> };

const TRIE_DEPTH = 3; // 16^3 = 4096 buckets for O(1) immutable updates

function fnv1a(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

function trieGet(node: TrieNode | undefined, id: string, h: number, depth = 0): AppliedEntry | undefined {
  if (!node) return undefined;
  if (depth === TRIE_DEPTH) return node.leaf?.[id];
  return trieGet(node.children?.[(h >>> (depth * 4)) & 15], id, h, depth + 1);
}

function trieSet(node: TrieNode | undefined, id: string, entry: AppliedEntry, h: number, depth = 0): TrieNode {
  if (depth === TRIE_DEPTH) return { leaf: { ...node?.leaf, [id]: entry } };
  const slot = (h >>> (depth * 4)) & 15;
  const nextChildren = node?.children ? [...node.children] : [];
  nextChildren[slot] = trieSet(nextChildren[slot], id, entry, h, depth + 1);
  return { children: nextChildren };
}

function trieCollect(node: TrieNode | undefined, out: Record<string, AppliedEntry>): void {
  if (!node) return;
  if (node.leaf) {
    for (const [id, entry] of Object.entries(node.leaf)) out[id] = { ...entry };
    return;
  }
  if (node.children) for (const child of node.children) trieCollect(child, out);
}

/** Immutable city aggregate: every change returns a new City. */
export class City {
  private constructor(
    private readonly state: CoreState,
    private readonly config: CityConfig,
    private readonly applied: TrieNode | undefined,
  ) {}

  /** A new city; `last_rollover_day` stays empty until the first rollover. */
  static create(userId: string, config: CityConfig): City {
    return new City(
      {
        user_id: userId,
        points: 0,
        buildings_total: config.startBuildings,
        decisions_progress: 0,
        last_rollover_day: "",
      },
      config,
      undefined,
    );
  }

  static fromState(state: CityState, config: CityConfig): City {
    let applied: TrieNode | undefined;
    for (const [id, entry] of Object.entries(state.applied)) {
      applied = trieSet(applied, id, { ...entry }, fnv1a(id));
    }
    const { applied: _ignored, ...core } = state;
    return new City({ ...core }, config, applied);
  }

  summary(): CoreState {
    return { ...this.state };
  }

  withPoints(points: number): City {
    return new City(
      { ...this.state, points: Math.max(0, Math.min(points, this.state.buildings_total * this.config.pointsPerRuin)) },
      this.config,
      this.applied,
    );
  }

  toState(): CityState {
    const applied: Record<string, AppliedEntry> = {};
    trieCollect(this.applied, applied);
    return { ...this.state, applied };
  }

  get ruins(): number {
    const { buildings_total, points } = this.state;
    return Math.min(buildings_total, Math.floor(points / this.config.pointsPerRuin));
  }

  /** Idempotent upsert: re-sending a session only applies what changed since the last time. */
  applySession(s: SessionSummary): City {
    if (s.user_id !== this.state.user_id) {
      throw new DomainError(`session ${s.session_id} belongs to user ${s.user_id}`);
    }
    const decisions = new DecisionPolicy(this.config);
    const hash = fnv1a(s.session_id);
    const before = trieGet(this.applied, s.session_id, hash);
    const sessionPoints = new PointsPolicy(this.config).pointsFor(s);
    const counted = before?.decision_counted ?? false;
    const countNow = !counted && decisions.isGoodDecision(s.response);
    const bonus = countNow ? decisions.leaveBonus(s.response) : 0;
    const built = countNow ? this.withDecision() : this.state;
    const points = this.state.points + sessionPoints - (before?.points ?? 0) - bonus;
    const entry = { points: sessionPoints, decision_counted: counted || countNow };
    const next: CoreState = {
      ...built,
      points: Math.max(0, Math.min(points, built.buildings_total * this.config.pointsPerRuin)),
    };
    return new City(next, this.config, trieSet(this.applied, s.session_id, entry, hash));
  }

  /** Halves the points once for every day start since the last rollover. */
  rollover(now: number, tz: string): City {
    const days = new DayBoundary(this.config);
    const last = this.state.last_rollover_day;
    const today = days.dayKey(now, tz);
    if (last >= today) return this;
    let { points } = this.state;
    for (let i = last ? days.boundariesCrossed(last, now, tz) : 0; i > 0; i--) {
      if (points === 0) break;
      points = Math.floor(points / 2);
    }
    return new City({ ...this.state, points, last_rollover_day: today }, this.config, this.applied);
  }

  private withDecision(): CoreState {
    const { buildings_total, decisions_progress } = this.state;
    if (decisions_progress + 1 < this.config.decisionsPerBuilding) {
      return { ...this.state, decisions_progress: decisions_progress + 1 };
    }
    return {
      ...this.state,
      decisions_progress: 0,
      buildings_total: Math.min(this.config.maxSlots, buildings_total + 1),
    };
  }
}
