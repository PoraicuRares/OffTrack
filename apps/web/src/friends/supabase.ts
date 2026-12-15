/**
 * The few calls multiplayer needs, straight to Supabase's REST API (no SDK): an anonymous account, our city's
 * numbers, our friends' cities and the friend codes. Off when the app is built without the two env values.
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const SESSION_KEY = "offtrack.auth";

export const friendsEnabled = Boolean(URL && KEY);

type Session = { access_token: string; refresh_token: string; expires_at: number; user_id: string };

const load = (): Session | null => {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
    return s && typeof s.access_token === "string" && typeof s.refresh_token === "string" && typeof s.user_id === "string" ? s : null;
  } catch {
    return null;
  }
};
const store = (s: Session) => {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    // storage off: a new anonymous account next time
  }
};

const FETCH_TIMEOUT_MS = 10_000;

async function auth(path: string, body: object): Promise<Session> {
  const res = await fetch(`${URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: KEY!, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout?.(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`auth ${res.status}`);
  const r = (await res.json()) as { access_token: string; refresh_token: string; expires_in: number; user: { id: string } };
  const s = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() + r.expires_in * 1000, user_id: r.user.id };
  store(s);
  return s;
}

let pending: Promise<Session> | null = null;

/** Our anonymous account: made once, refreshed a minute before it runs out. */
export function session(): Promise<Session> {
  const s = load();
  if (s && s.expires_at - Date.now() > 60_000) return Promise.resolve(s);
  pending ??= (s ? auth("token?grant_type=refresh_token", { refresh_token: s.refresh_token }).catch(() => auth("signup", { data: {} })) : auth("signup", { data: {} })).finally(() => {
    pending = null;
  });
  return pending;
}

async function rest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const s = await session();
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout?.(FETCH_TIMEOUT_MS),
    headers: { apikey: KEY!, Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json", ...init.headers },
  });
  if (!res.ok) throw new Error(`${path.split("?")[0]} ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export type MyCityRow = { name: string; seed: string; points: number; buildings_total: number; decisions_progress: number; streak: number };

/** Saves our city's numbers; the server gives back our row with its friend code. */
export async function saveMyCity(row: MyCityRow): Promise<{ friend_code: string; name: string }> {
  const { user_id } = await session();
  const [saved] = await rest<{ friend_code: string; name: string }[]>("cities?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify({ ...row, user_id, updated_at: new Date().toISOString() }),
  });
  if (!saved) throw new Error("cities: no row");
  return saved;
}

/** Our friends' cities (the database only lets us read those). */
export async function friendRows(): Promise<unknown[]> {
  const { user_id } = await session();
  return rest<unknown[]>(`cities?select=user_id,name,seed,points,buildings_total,decisions_progress,streak,updated_at&user_id=neq.${user_id}&order=updated_at.desc`);
}

/** Adds the friend with this code (both ways); their name, or null for an unknown code. */
export const addFriend = (code: string) =>
  rest<string | null>("rpc/add_friend", { method: "POST", body: JSON.stringify({ code: code.trim().toUpperCase() }) });

export const removeFriend = (friend: string) => rest<null>("rpc/remove_friend", { method: "POST", body: JSON.stringify({ friend }) });
