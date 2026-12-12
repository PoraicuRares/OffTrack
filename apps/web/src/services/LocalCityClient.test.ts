import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WsMessage } from "@busola/engine";
import { reelsSummary } from "../domain/cityFromReels";
import { LocalCityClient } from "./LocalCityClient";

const user = "demo";

function watch(client: LocalCityClient) {
  const messages: WsMessage[] = [];
  client.subscribe(user, (m) => messages.push(m));
  return messages;
}

describe("LocalCityClient", () => {
  it("starts with a clean city and sends it on subscribe", async () => {
    const client = new LocalCityClient();
    const messages = watch(client);
    await Promise.resolve();
    expect(messages[0]).toMatchObject({ type: "city", data: { buildings_total: 6, ruins: 0, health: 100 } });
  });

  it("three good decisions build one building", async () => {
    const client = new LocalCityClient();
    const messages = watch(client);
    await client.decision(user, "leave");
    await client.decision(user, "calm");
    expect((await client.getCity(user)).decisions_progress).toBe(2);
    const view = await client.decision(user, "leave");
    expect(view).toMatchObject({ buildings_total: 7, decisions_progress: 0 });
    expect(messages).toContainEqual({ type: "event", data: { kind: "built", text: "Clădire nouă în oraș!" } });
  });

  it("20 aimless minutes ruin a building", async () => {
    const client = new LocalCityClient();
    const messages = watch(client);
    const view = await client.decision(user, "drift20");
    expect(view).toMatchObject({ points: 10, ruins: 1 });
    expect(messages).toContainEqual({ type: "event", data: { kind: "ruin", text: "O clădire s-a prăbușit" } });
  });

  it("builds the city from phone sessions and tells about the ruins", async () => {
    const client = new LocalCityClient();
    const messages = watch(client);
    const now = Date.UTC(2026, 11, 10, 10); // 12:00 in Bucharest
    const start = now - 60 * 60_000;
    const reels = reelsSummary(user, { start, end: start + 40 * 60_000 }, now)!;
    client.setSessions(user, [reels], now);
    expect(await client.getCity(user)).toMatchObject({ points: 20, ruins: 2 });
    expect(messages).toContainEqual({ type: "event", data: { kind: "ruin", text: "O clădire s-a prăbușit" } });
    const seen = messages.length;
    client.setSessions(user, [reels], now + 1000); // nothing visible changed
    expect(messages).toHaveLength(seen);
    client.setSessions(user, [], now);
    expect(await client.getCity(user)).toMatchObject({ points: 0, ruins: 0 });
  });

  it("reset gives a fresh city", async () => {
    const client = new LocalCityClient();
    await client.decision(user, "drift20");
    expect(await client.reset(user)).toMatchObject({ points: 0, ruins: 0 });
  });

  it("stops sending after unsubscribe", async () => {
    const client = new LocalCityClient();
    const messages: WsMessage[] = [];
    client.subscribe(user, (m) => messages.push(m))();
    await client.decision(user, "drift20");
    expect(messages).toEqual([]);
  });

  describe("simulation", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("a month of doomscroll ruins the city, recovery rebuilds it", async () => {
      const client = new LocalCityClient();
      const messages = watch(client);
      await client.simulate(user, "doomscroll", 30, 15);
      await vi.advanceTimersByTimeAsync(15_000);
      const ruined = await client.getCity(user);
      expect(ruined.ruins).toBeGreaterThanOrEqual(5);
      expect(messages.filter((m) => m.type === "demo_progress")).toHaveLength(30);
      expect(messages.at(-1)).toEqual({ type: "demo_progress", data: { day: 30, days: 30, profile: "doomscroll" } });

      await client.simulate(user, "recovery", 7, 8);
      await vi.advanceTimersByTimeAsync(8_000);
      const healed = await client.getCity(user);
      expect(healed.ruins).toBeLessThan(ruined.ruins);
      expect(healed.buildings_total).toBeGreaterThan(ruined.buildings_total);
    });

    it("a new simulation or a reset cancels the running one", async () => {
      const client = new LocalCityClient();
      const messages = watch(client);
      await client.simulate(user, "doomscroll", 30, 15);
      await vi.advanceTimersByTimeAsync(3_000);
      await client.reset(user);
      const seen = messages.length;
      await vi.advanceTimersByTimeAsync(15_000);
      expect(messages).toHaveLength(seen);
      expect(await client.getCity(user)).toMatchObject({ points: 0, ruins: 0 });
    });
  });
});
