import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createContainer } from "../src/container";

const tmpDb = () => join(mkdtempSync(join(tmpdir(), "busola-")), "db.json");
const setup = (dbPath = tmpDb()) => createContainer({ dbPath });

describe("HTTP skeleton", () => {
  it("reports health with CORS open", async () => {
    const res = await request(setup().app).get("/api/health");
    expect(res.body).toEqual({ ok: true });
    expect(res.headers["access-control-allow-origin"]).toBe("*");
  });

  it("creates a user with a short id and keeps it after a restart", async () => {
    const dbPath = tmpDb();
    const first = setup(dbPath);
    const res = await request(first.app).post("/api/users").send({ display_name: "Ana" });
    expect(res.body.user_id).toHaveLength(8);
    first.store.flush();
    const restarted = setup(dbPath);
    expect(restarted.store.users.get(res.body.user_id)?.display_name).toBe("Ana");
  });

  it("seeds the demo user", () => {
    expect(setup().store.users.get("demo")?.display_name).toBe("Demo");
  });

  it("answers 400 with issues for an invalid body and for broken JSON", async () => {
    const { app } = setup();
    const invalid = await request(app).post("/api/users").send({ display_name: "  " });
    expect(invalid.status).toBe(400);
    expect(invalid.body.issues).toHaveLength(1);
    const broken = await request(app).post("/api/users").type("json").send("{nope");
    expect(broken.status).toBe(400);
  });

  it("answers 404 for an unknown API route", async () => {
    expect((await request(setup().app).get("/api/nope")).status).toBe(404);
  });

  it("serves the web build with SPA fallback", async () => {
    const webDist = mkdtempSync(join(tmpdir(), "busola-web-"));
    writeFileSync(join(webDist, "index.html"), "<p>oras</p>");
    const { app } = createContainer({ dbPath: tmpDb(), webDist });
    expect((await request(app).get("/demo")).text).toBe("<p>oras</p>");
  });

  it("refuses to start on a corrupted database instead of overwriting it", () => {
    const dbPath = tmpDb();
    writeFileSync(dbPath, '{"users": 3}');
    expect(() => setup(dbPath)).toThrow();
    expect(readFileSync(dbPath, "utf8")).toBe('{"users": 3}');
  });
});
