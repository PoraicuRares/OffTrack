import type { FriendCity } from "./friendCity";

/** Made-up friends for the Dev tab: a healthy city, a smoggy one, one in ruins and a brand new one. */
export const TEST_FRIENDS: readonly FriendCity[] = [
  { id: "test-andrei", name: "Andrei", seed: "andrei", points: 0, buildings_total: 16, decisions_progress: 2, streak: 6, updated_at: "" },
  { id: "test-maria", name: "Maria", seed: "maria", points: 50, buildings_total: 11, decisions_progress: 1, streak: 0, updated_at: "" },
  { id: "test-ioana", name: "Ioana", seed: "ioana", points: 100, buildings_total: 9, decisions_progress: 0, streak: 0, updated_at: "" },
  { id: "test-vlad", name: "Vlad", seed: "vlad", points: 0, buildings_total: 6, decisions_progress: 1, streak: 1, updated_at: "" },
];
