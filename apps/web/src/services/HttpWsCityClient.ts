import type { CityView, WsMessage } from "@busola/engine";
import type { CityClient, DemoDecision, DemoProfile, Unsubscribe } from "./CityClient";

const RECONNECT_START_MS = 1000;
const RECONNECT_MAX_MS = 8000;

/** `?server=http://192.168.1.5:3000` points the web at another machine; empty = the page's own origin. */
export function serverBase(search: string): string {
  return (new URLSearchParams(search).get("server") ?? "").replace(/\/+$/, "");
}

export function wsUrl(base: string, userId: string, page: Pick<Location, "protocol" | "host"> = location): string {
  const origin = base || `${page.protocol}//${page.host}`;
  return `${origin.replace(/^http/, "ws")}/ws?user_id=${encodeURIComponent(userId)}`;
}

/** Anything from the network is checked before the UI trusts it; null = ignore the message. */
export function parseMessage(raw: unknown): WsMessage | null {
  try {
    const message: unknown = JSON.parse(String(raw));
    if (typeof message !== "object" || message === null) return null;
    const { type, data } = message as { type?: unknown; data?: unknown };
    if (typeof data !== "object" || data === null) return null;
    if (type === "city") return isCityView(data) ? { type, data } : null;
    if (type === "event") return typeof (data as { text?: unknown }).text === "string" ? (message as WsMessage) : null;
    if (type === "demo_progress") return message as WsMessage;
  } catch {
    // not JSON: ignore
  }
  return null;
}

function isCityView(value: object): value is CityView {
  return Array.isArray((value as { slots?: unknown }).slots) && typeof (value as { health?: unknown }).health === "number";
}

/** The real server (ARCHITECTURE §6): REST for actions, a reconnecting WebSocket for live updates. */
export class HttpWsCityClient implements CityClient {
  constructor(private readonly base = "") {}

  /** Is there a server to talk to? Used to fall back to the mock. */
  async isUp(timeoutMs = 1500): Promise<boolean> {
    try {
      const res = await fetch(`${this.base}/api/health`, { signal: AbortSignal.timeout(timeoutMs) });
      return res.ok && ((await res.json()) as { ok?: unknown }).ok === true;
    } catch {
      return false;
    }
  }

  getCity(userId: string): Promise<CityView> {
    return this.request(`/api/users/${encodeURIComponent(userId)}/city`);
  }

  subscribe(userId: string, onMessage: (message: WsMessage) => void): Unsubscribe {
    let socket: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = RECONNECT_START_MS;
    let closed = false;
    const connect = () => {
      socket = new WebSocket(wsUrl(this.base, userId));
      socket.onopen = () => (delay = RECONNECT_START_MS);
      socket.onmessage = (e) => {
        const message = parseMessage(e.data);
        if (message) onMessage(message);
      };
      socket.onclose = () => {
        if (closed) return;
        timer = setTimeout(connect, delay);
        delay = Math.min(delay * 2, RECONNECT_MAX_MS);
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket?.close();
    };
  }

  async simulate(userId: string, profile: DemoProfile, days: number, durationSec: number): Promise<void> {
    await this.request("/api/demo/simulate", { user_id: userId, profile, days, duration_sec: durationSec });
  }

  decision(userId: string, kind: DemoDecision): Promise<CityView> {
    return this.request("/api/demo/decision", { user_id: userId, kind });
  }

  reset(userId: string): Promise<CityView> {
    return this.request("/api/demo/reset", { user_id: userId });
  }

  private async request<T = CityView>(path: string, body?: object): Promise<T> {
    const res = await fetch(`${this.base}${path}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return (await res.json()) as T;
  }
}
