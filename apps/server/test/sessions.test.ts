import type { SessionSummary } from "@busola/engine";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startServer, subscribe } from "./ws-client";

const DAY_MS = 86_400_000;
const NOW = Date.parse("2026-12-01T12:00:00+02:00");
let now = NOW;
const clock = { now: () => now };
let running: Awaited<ReturnType<typeof startServer>> | undefined;

async function setup(options = {}) {
  now = NOW;
  running = await startServer({ clock, ...options });
  return running;
}

afterEach(() => running?.close());

const summary = (overrides: Partial<SessionSummary> = {}): SessionSummary => ({
  session_id: "00000000-0000-0000-0000-000000000001",
  user_id: "demo",
  app: "instagram",
  started_at: NOW,
  updated_at: NOW,
  ended: false,
  entry_source: "launcher",
  intent: "none",
  on_purpose_sec: 0,
  aimless_sec: 40 * 60,
  night_aimless_sec: 0,
  drifted: true,
  response: null,
  ...overrides,
});

const settled = () => new Promise((done) => setTimeout(done, 100));

describe("POST /api/sessions", () => {
  it("13. rejects an invalid body; a valid one returns the city and one `city` message", async () => {
    const { app, server } = await setup();
    const client = await subscribe(server, "demo");
    await vi.waitFor(() => expect(client.of("city")).toHaveLength(1)); // sent on connect

    const invalid = await request(app).post("/api/sessions").send({ user_id: "demo" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.issues.length).toBeGreaterThan(0);

    const valid = await request(app).post("/api/sessions").send(summary());
    expect(valid.status).toBe(200);
    expect(valid.body).toMatchObject({ user_id: "demo", points: 20, ruins: 2 });
    await settled();
    expect(client.of("city").slice(1)).toEqual([{ type: "city", data: valid.body }]);
    expect(client.of("event").map((m) => m.data)).toEqual([
      { kind: "ruin", text: "O clădire s-a prăbușit" },
      { kind: "drift", text: "Ai luat-o puțin pe alături" },
    ]);
  });

  it("announces a decision once, however often it is re-sent", async () => {
    const { app, server } = await setup();
    const client = await subscribe(server, "demo");
    const calm = summary({ aimless_sec: 0, drifted: false, response: "calm" });
    await request(app).post("/api/sessions").send(calm);
    await request(app).post("/api/sessions").send(calm);
    await settled();
    expect(client.of("event").map((m) => m.data.kind)).toEqual(["calm"]);
  });

  it("ignores a snapshot older than the one already stored", async () => {
    const { app } = await setup();
    await request(app)
      .post("/api/sessions")
      .send(summary({ updated_at: NOW + 60_000 }));
    const late = await request(app)
      .post("/api/sessions")
      .send(summary({ aimless_sec: 60 }));
    expect(late.body.points).toBe(20);
  });

  it("answers 404 for an unknown user", async () => {
    const { app } = await setup();
    const res = await request(app)
      .post("/api/sessions")
      .send(summary({ user_id: "ghost" }));
    expect(res.status).toBe(404);
  });
});

describe("GET city and sessions", () => {
  it("halves the points on the first read of the next day and tells subscribers", async () => {
    const { app, server } = await setup();
    await request(app).post("/api/sessions").send(summary());
    const client = await subscribe(server, "demo");
    now = NOW + DAY_MS;
    const res = await request(app).get("/api/users/demo/city");
    expect(res.body).toMatchObject({ points: 10, ruins: 1 });
    await vi.waitFor(() => expect(client.of("event").map((m) => m.data.kind)).toEqual(["rebuilt"]));
  });

  it("lists the sessions of one city day, today by default", async () => {
    const { app } = await setup();
    await request(app).post("/api/sessions").send(summary());
    expect((await request(app).get("/api/users/demo/sessions")).body).toHaveLength(1);
    expect((await request(app).get("/api/users/demo/sessions?day=2026-12-01")).body).toHaveLength(1);
    expect((await request(app).get("/api/users/demo/sessions?day=2026-11-30")).body).toEqual([]);
    expect((await request(app).get("/api/users/demo/sessions?day=ieri")).status).toBe(400);
    expect((await request(app).get("/api/users/ghost/city")).status).toBe(404);
  });
});

describe("/ws", () => {
  it("closes the connection for an unknown user", async () => {
    const { server } = await setup();
    const client = await subscribe(server, "ghost");
    const code = await new Promise((done) => client.socket.once("close", done));
    expect(code).toBe(1008);
  });

  it("spaces messages out and keeps only the newest city", async () => {
    const { app, server } = await setup({ wsGapMs: 250 });
    const client = await subscribe(server, "demo");
    await vi.waitFor(() => expect(client.of("city")).toHaveLength(1));
    for (const minutes of [2, 4, 6]) {
      await request(app)
        .post("/api/sessions")
        .send(summary({ aimless_sec: minutes * 60, drifted: false }));
    }
    await new Promise((done) => setTimeout(done, 600));
    expect(client.of("city").map((m) => m.data.points)).toEqual([0, 3]);
  });
});
