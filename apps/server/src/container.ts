import { CityConfig, CityViewFactory, DayBoundary, type Clock } from "@busola/engine";
import { createServer } from "node:http";
import { CityService } from "./application/city-service";
import { DemoService } from "./application/demo-service";
import { UserService } from "./application/user-service";
import { createApp } from "./http/app";
import { cityController } from "./http/city-controller";
import { demoController } from "./http/demo-controller";
import { sessionsController } from "./http/sessions-controller";
import { usersController } from "./http/users-controller";
import { JsonFileStore } from "./infrastructure/json-file-store";
import { SystemClock } from "./infrastructure/system-clock";
import { WsCityEventPublisher } from "./infrastructure/ws-city-event-publisher";

const WS_GAP_MS = 250; // at most 4 messages per second per client

export interface ContainerOptions {
  dbPath: string;
  webDist?: string;
  clock?: Clock;
  wsGapMs?: number;
}

/** Composition root: the only place that knows which implementation serves which port. */
export function createContainer(options: ContainerOptions) {
  const { dbPath, webDist, clock = new SystemClock(), wsGapMs = WS_GAP_MS } = options;
  const config = new CityConfig();
  const days = new DayBoundary(config);
  const store = new JsonFileStore(dbPath, days);
  const users = new UserService(store.users);
  users.ensureDemoUser();
  const publisher = new WsCityEventPublisher(wsGapMs);
  const cities = new CityService({
    users: store.users,
    cities: store.cities,
    sessions: store.sessions,
    views: new CityViewFactory(config),
    publisher,
    clock,
    config,
    days,
  });
  const demo = new DemoService({ cities, publisher, clock, config, days });
  const controllers = [
    usersController(users),
    cityController(cities),
    sessionsController(cities),
    demoController(demo),
  ];
  const app = createApp(controllers, webDist);
  const server = createServer(app);
  publisher.attach(server, (userId) => cities.getCity(userId));
  /** Stops listening and writes what is still pending. */
  const close = () => {
    demo.stop();
    publisher.close();
    server.close();
    store.flush();
  };
  return { app, server, store, close };
}
