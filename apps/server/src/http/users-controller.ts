import { Router } from "express";
import type { UserService } from "../application/user-service";
import { createUserSchema } from "../validation/schemas";

export function usersController(users: UserService): Router {
  return Router().post("/users", (req, res) => {
    const { display_name } = createUserSchema.parse(req.body);
    res.json({ user_id: users.createUser(display_name) });
  });
}
