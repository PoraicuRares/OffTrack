import { randomUUID } from "node:crypto";
import type { UserRepository } from "../ports/user-repository";

const DEMO_USER = { user_id: "demo", display_name: "Demo" };
const ID_LENGTH = 8;

export class UserService {
  constructor(private readonly users: UserRepository) {}

  createUser(displayName: string): string {
    const user_id = randomUUID().slice(0, ID_LENGTH);
    this.users.create({ user_id, display_name: displayName });
    return user_id;
  }

  ensureDemoUser(): void {
    if (!this.users.get(DEMO_USER.user_id)) this.users.create(DEMO_USER);
  }
}
