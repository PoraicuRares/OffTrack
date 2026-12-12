import { Router } from "express";
import type { DemoService } from "../application/demo-service";
import { decisionSchema, resetSchema, simulateSchema } from "../validation/schemas";

export function demoController(demo: DemoService): Router {
  return Router()
    .post("/demo/simulate", (req, res) => {
      const { user_id, profile, days, duration_sec } = simulateSchema.parse(req.body);
      demo.simulate(user_id, profile, days, duration_sec);
      res.json({ started: true });
    })
    .post("/demo/decision", (req, res) => {
      const { user_id, kind } = decisionSchema.parse(req.body);
      res.json(demo.decision(user_id, kind));
    })
    .post("/demo/reset", (req, res) => {
      res.json(demo.reset(resetSchema.parse(req.body).user_id));
    });
}
