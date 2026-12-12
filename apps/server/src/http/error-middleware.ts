import { DomainError } from "@busola/engine";
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { UnknownUserError } from "../application/errors";
import { logger } from "../infrastructure/logger";

/** Express body-parser errors carry their own 4xx status. */
const clientStatus = (error: unknown): number | undefined => {
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" && status < 500 ? status : undefined;
};

/** The one place that turns thrown errors into HTTP answers. */
export const errorMiddleware: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    res.status(400).json({ error: "invalid_request", issues: error.issues });
  } else if (error instanceof UnknownUserError) {
    res.status(404).json({ error: error.message });
  } else if (error instanceof DomainError) {
    res.status(400).json({ error: error.message });
  } else if (clientStatus(error)) {
    res.status(clientStatus(error)!).json({ error: "invalid_request" });
  } else {
    logger.error(`${req.method} ${req.path} failed`, error);
    res.status(500).json({ error: "internal" });
  }
};
