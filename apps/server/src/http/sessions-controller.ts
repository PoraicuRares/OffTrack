import { Router } from "express";
import type { CityService } from "../application/city-service";
import { sessionSummarySchema } from "../validation/schemas";

export function sessionsController(cities: CityService): Router {
  return Router().post("/sessions", (req, res) => {
    res.json(cities.recordSession(sessionSummarySchema.parse(req.body)));
  });
}
