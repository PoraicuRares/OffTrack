import type { WsMessage } from "@busola/engine";
import type { WebSocket } from "ws";

const keyOf = (m: WsMessage): string => (m.type === "event" ? `event:${m.data.kind}` : m.type);

/**
 * Sends to one client at most once per `gapMs`. A message still waiting is replaced by a newer one of
 * the same kind, so a slow stream skips stale cities instead of falling behind.
 */
export class ClientQueue {
  private readonly pending = new Map<string, WsMessage>();
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly socket: WebSocket,
    private readonly gapMs: number,
  ) {
    socket.on("close", () => clearTimeout(this.timer));
  }

  send(message: WsMessage): void {
    this.pending.set(keyOf(message), message);
    if (!this.timer) this.flush();
  }

  private flush(): void {
    this.timer = undefined;
    const [next] = this.pending;
    if (!next || this.socket.readyState !== this.socket.OPEN) return;
    this.pending.delete(next[0]);
    this.socket.send(JSON.stringify(next[1]));
    this.timer = setTimeout(() => this.flush(), this.gapMs);
  }
}
