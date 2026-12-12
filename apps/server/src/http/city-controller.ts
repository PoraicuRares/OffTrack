import { Router } from "express";
import { z } from "zod";
import type { CityService } from "../application/city-service";

const sessionsQuerySchema = z.object({ day: z.iso.date().optional() });

export function cityController(cities: CityService): Router {
  return Router()
    .get("/users/:id/city", (req, res) => void res.json(cities.getCity(req.params.id)))
    .get("/users/:id/sessions", (req, res) => {
      const { day } = sessionsQuerySchema.parse(req.query);
      res.json(cities.listSessions(req.params.id, day));
    });
}
