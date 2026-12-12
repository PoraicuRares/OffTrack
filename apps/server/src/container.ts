import { CityConfig, DayBoundary } from "@busola/engine";
import { UserService } from "./application/user-service";
import { createApp } from "./http/app";
import { usersController } from "./http/users-controller";
import { JsonFileStore } from "./infrastructure/json-file-store";

export interface ContainerOptions {
  dbPath: string;
  webDist?: string;
}

/** Composition root: the only place that knows which implementation serves which port. */
export function createContainer({ dbPath, webDist }: ContainerOptions) {
  const config = new CityConfig();
  const store = new JsonFileStore(dbPath, new DayBoundary(config));
  const users = new UserService(store.users);
  users.ensureDemoUser();
  const app = createApp([usersController(users)], webDist);
  return { app, store };
}
