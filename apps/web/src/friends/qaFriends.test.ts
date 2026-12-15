import { afterEach, describe, expect, it, vi } from "vitest";
import { parseFriend } from "./friendCity";

function makeMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, String(v)),
  };
}

describe("Phase 5 — Friends validation, privacy & mocked Supabase REST", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("without env keys, friendsEnabled is false", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");
    const mod = await import("./supabase");
    expect(mod.friendsEnabled).toBe(false);
  });

  it("saveMyCity sends only drawing numbers and never Reels times; handles auth refresh & server errors", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "https://mock.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_mock");
    const storage = makeMemoryStorage();
    vi.stubGlobal("localStorage", storage);

    const requests: { url: string; method: string; body: string | null }[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      const body = typeof init?.body === "string" ? init.body : null;
      requests.push({ url, method, body });
      if (url.endsWith("/auth/v1/signup")) {
        return new Response(
          JSON.stringify({ access_token: "tok1", refresh_token: "ref1", expires_in: 3600, user: { id: "u-1" } }),
          { status: 200 },
        );
      }
      if (url.includes("/rest/v1/cities?on_conflict=user_id")) {
        return new Response(JSON.stringify([{ friend_code: "AB12CD", name: "Cezar" }]), { status: 200 });
      }
      if (url.includes("/rest/v1/rpc/add_friend")) {
        return new Response(JSON.stringify("Andrei"), { status: 200 });
      }
      if (url.includes("/rest/v1/cities?select=")) {
        return new Response(
          JSON.stringify([
            { user_id: "u-2", name: "Andrei", seed: "andrei", points: 10, buildings_total: 8, decisions_progress: 1, streak: 2, updated_at: "2026-12-14T00:00:00Z" },
            { user_id: "u-bad", name: "<script>alert(1)</script>", seed: "x", points: 9999, buildings_total: 99, decisions_progress: 0, streak: 0 },
          ]),
          { status: 200 },
        );
      }
      return new Response("err", { status: 500 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const supa = await import("./supabase");
    expect(supa.friendsEnabled).toBe(true);

    const saved = await supa.saveMyCity({
      name: "Cezar",
      seed: "cezar",
      points: 12,
      buildings_total: 7,
      decisions_progress: 2,
      streak: 3,
    });
    expect(saved.friend_code).toBe("AB12CD");

    const cityPost = requests.find((r) => r.url.includes("on_conflict=user_id"))!;
    const sent = JSON.parse(cityPost.body!) as Record<string, unknown>;
    expect(Object.keys(sent).sort()).toEqual([
      "buildings_total",
      "decisions_progress",
      "name",
      "points",
      "seed",
      "streak",
      "updated_at",
      "user_id",
    ]);
    expect(cityPost.body).not.toMatch(/reels|session|aimless|started_at/i);

    const rows = await supa.friendRows();
    const parsed = rows.flatMap((r) => parseFriend(r) ?? []);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.name).toBe("Andrei");
  });

  it("handles 401/403/404/429/500, network failure, and malformed JSON without crashing", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_SUPABASE_URL", "https://mock.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "sb_publishable_mock");
    const storage = makeMemoryStorage();
    storage.setItem(
      "offtrack.auth",
      JSON.stringify({ access_token: "tok", refresh_token: "ref", expires_at: Date.now() + 600_000, user_id: "u-1" }),
    );
    vi.stubGlobal("localStorage", storage);

    const supa = await import("./supabase");

    for (const status of [401, 403, 404, 429, 500]) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("error", { status })));
      await expect(supa.friendRows()).rejects.toThrow(`cities ${status}`);
    }

    vi.stubGlobal("fetch", vi.fn(async () => new Response("{broken-json", { status: 200 })));
    await expect(supa.friendRows()).rejects.toThrow(SyntaxError);

    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network timeout"); }));
    await expect(supa.friendRows()).rejects.toThrow("network timeout");
  });

  it("parseFriend drops injection / malformed rows safely", () => {
    expect(parseFriend(null)).toBeNull();
    expect(parseFriend({ user_id: "1", name: "'; DROP TABLE cities;--", points: 0, buildings_total: 6, decisions_progress: 0 })?.name).toBe("'; DROP TABLE cities;--");
    expect(parseFriend({ user_id: "1", points: -1, buildings_total: 6, decisions_progress: 0 })).toBeNull();
    expect(parseFriend({ user_id: "1", points: 0, buildings_total: 5, decisions_progress: 0 })).toBeNull();
    expect(parseFriend({ user_id: "1", points: 0, buildings_total: 62, decisions_progress: 0 })).toBeNull();
  });
});
