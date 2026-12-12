import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startServer, subscribe } from "./ws-client";

const DAY_MS = 86_400_000;
const NOW = Date.parse("2026-12-01T12:00:00+02:00");
let now = NOW;
let running: Awaited<ReturnType<typeof startServer>> | undefined;

async function setup() {
  now = NOW;
  running = await startServer({ clock: { now: () => now } });
  const client = await subscribe(running.server, "demo");
  await vi.waitFor(() => expect(client.of("city")).toHaveLength(1));
  return { ...running, client };
}

afterEach(() => running?.close());

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

describe("POST /api/demo/simulate", () => {
  it("14. emits many city messages and ends on the last day; a new run cancels the old one", async () => {
    const { app, client } = await setup();
    const simulate = (profile: string, days: number, duration_sec: number) =>
      request(app).post("/api/demo/simulate").send({ user_id: "demo", profile, days, duration_sec });

    expect((await simulate("doomscroll", 30, 0.6)).body).toEqual({ started: true });
    await vi.waitFor(() => expect(client.of("demo_progress").at(-1)?.data.day).toBe(30), { timeout: 3000 });
    expect(client.of("city").length).toBeGreaterThanOrEqual(10);
    expect(client.of("event")).toEqual([]);

    await simulate("doomscroll", 30, 3);
    await simulate("recovery", 5, 0.2);
    client.messages.length = 0;
    await pause(500);
    const progress = client.of("demo_progress").map((m) => m.data);
    expect(progress.at(-1)).toEqual({ day: 5, days: 5, profile: "recovery" });
    expect(progress.every((p) => p.profile === "recovery")).toBe(true);
  });

  it("leaves the calendar on today, so the next real morning still halves", async () => {
    const { app, client, store } = await setup();
    await request(app)
      .post("/api/demo/simulate")
      .send({ user_id: "demo", profile: "doomscroll", days: 5, duration_sec: 0.1 });
    await vi.waitFor(() => expect(client.of("demo_progress").at(-1)?.data.day).toBe(5));
    const after = store.cities.get("demo")!;
    expect(after.last_rollover_day).toBe("2026-12-01");
    expect(after.points).toBeGreaterThan(0);
    now = NOW + DAY_MS;
    const res = await request(app).get("/api/users/demo/city");
    expect(res.body.points).toBe(Math.floor(after.points / 2));
  });

  it("rejects bad input and unknown users", async () => {
    const { app } = await setup();
    const post = (body: object) => request(app).post("/api/demo/simulate").send(body);
    expect((await post({ user_id: "demo", profile: "party" })).status).toBe(400);
    expect((await post({ user_id: "demo", profile: "recovery", days: 0 })).status).toBe(400);
    expect((await post({ user_id: "ghost", profile: "recovery" })).status).toBe(404);
  });
});

describe("stage buttons", () => {
  it("drift20 ruins a building, leave and calm move towards a new one, reset starts over", async () => {
    const { app, client } = await setup();
    const decide = (kind: string) => request(app).post("/api/demo/decision").send({ user_id: "demo", kind });

    expect((await decide("drift20")).body).toMatchObject({ points: 10, ruins: 1 });
    expect((await decide("leave")).body).toMatchObject({ points: 5, decisions_progress: 1 });
    expect((await decide("calm")).body).toMatchObject({ points: 5, decisions_progress: 2 });
    expect((await decide("calm")).body).toMatchObject({ buildings_total: 7, decisions_progress: 0 });
    await pause(100);
    expect(new Set(client.of("event").map((m) => m.data.kind))).toEqual(
      new Set(["drift", "ruin", "leave", "rebuilt", "calm", "built"]),
    );

    const reset = await request(app).post("/api/demo/reset").send({ user_id: "demo" });
    expect(reset.body).toMatchObject({ points: 0, buildings_total: 6, decisions_progress: 0 });
  });

  it("reset stops a running simulation", async () => {
    const { app, client, store } = await setup();
    await request(app)
      .post("/api/demo/simulate")
      .send({ user_id: "demo", profile: "doomscroll", days: 30, duration_sec: 1 });
    await request(app).post("/api/demo/reset").send({ user_id: "demo" });
    client.messages.length = 0;
    await pause(200);
    expect(client.of("demo_progress")).toEqual([]);
    expect(store.cities.get("demo")?.points).toBe(0);
  });
});
