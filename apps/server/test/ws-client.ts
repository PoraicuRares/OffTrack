import type { WsMessage } from "@busola/engine";
import { mkdtempSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";
import { createContainer, type ContainerOptions } from "../src/container";

/** A real server on a free port, with a temporary database. */
export async function startServer(options: Partial<ContainerOptions> = {}) {
  const dbPath = join(mkdtempSync(join(tmpdir(), "busola-")), "db.json");
  const container = createContainer({ dbPath, wsGapMs: 0, ...options });
  await new Promise<void>((done) => container.server.listen(0, done));
  return container;
}

/** Subscribes to a user's stream and collects everything it receives. */
export async function subscribe(server: Awaited<ReturnType<typeof startServer>>["server"], userId: string) {
  const { port } = server.address() as AddressInfo;
  const socket = new WebSocket(`ws://localhost:${port}/ws?user_id=${userId}`);
  const messages: WsMessage[] = [];
  socket.on("message", (data) => messages.push(JSON.parse(data.toString()) as WsMessage));
  await new Promise((done, fail) => socket.once("open", done).once("error", fail));
  const of = <T extends WsMessage["type"]>(type: T) =>
    messages.filter((m): m is Extract<WsMessage, { type: T }> => m.type === type);
  return { socket, messages, of };
}
