import type { CityView, WsMessage } from "@busola/engine";
import type { Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import type { CityEvent, CityEventPublisher, DemoProgress } from "../ports/city-event-publisher";
import { ClientQueue } from "./client-queue";
import { logger } from "./logger";

const POLICY_VIOLATION = 1008;

/** `/ws?user_id=` with one room per user. */
export class WsCityEventPublisher implements CityEventPublisher {
  private readonly rooms = new Map<string, Set<ClientQueue>>();
  private wss: WebSocketServer | undefined;

  constructor(private readonly gapMs: number) {}

  /** Starts accepting sockets; `snapshot` gives the city a client gets on connect. */
  attach(server: Server, snapshot: (userId: string) => CityView): void {
    this.wss = new WebSocketServer({ server, path: "/ws" });
    this.wss.on("connection", (socket, req) => {
      const userId = new URL(req.url ?? "", "http://localhost").searchParams.get("user_id") ?? "";
      socket.on("error", (error) => logger.error(`websocket of ${userId} failed`, error));
      try {
        // Before joining: the snapshot may itself publish, and the client must get the city once.
        const data = snapshot(userId);
        this.join(userId, socket).send({ type: "city", data });
      } catch (error) {
        logger.error(`websocket refused for "${userId}"`, error);
        socket.close(POLICY_VIOLATION);
      }
    });
  }

  close(): void {
    for (const socket of this.wss?.clients ?? []) socket.terminate();
    this.wss?.close();
  }

  publishCity(view: CityView): void {
    this.broadcast(view.user_id, { type: "city", data: view });
  }

  publishEvent(userId: string, event: CityEvent): void {
    this.broadcast(userId, { type: "event", data: event });
  }

  publishProgress(userId: string, progress: DemoProgress): void {
    this.broadcast(userId, { type: "demo_progress", data: progress });
  }

  private join(userId: string, socket: WebSocket): ClientQueue {
    const queue = new ClientQueue(socket, this.gapMs);
    const room = this.rooms.get(userId) ?? new Set();
    this.rooms.set(userId, room.add(queue));
    socket.on("close", () => room.delete(queue));
    return queue;
  }

  private broadcast(userId: string, message: WsMessage): void {
    for (const queue of this.rooms.get(userId) ?? []) queue.send(message);
  }
}
