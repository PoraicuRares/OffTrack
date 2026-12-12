import cors from "cors";
import express, { Router, type Express } from "express";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { errorMiddleware } from "./error-middleware";

/** Assembles the Express app: the API under /api, the web build (if any) everywhere else. */
export function createApp(controllers: Router[], webDist?: string): Express {
  const api = Router();
  api.get("/health", (_req, res) => void res.json({ ok: true }));
  api.use(...controllers);
  api.use((_req, res) => void res.status(404).json({ error: "not_found" }));

  const app = express();
  app.use(cors(), express.json());
  app.use("/api", api);
  if (webDist && existsSync(webDist)) {
    const index = resolve(join(webDist, "index.html"));
    app.use(express.static(webDist));
    app.get(/.*/, (_req, res) => res.sendFile(index));
  }
  app.use(errorMiddleware);
  return app;
}
