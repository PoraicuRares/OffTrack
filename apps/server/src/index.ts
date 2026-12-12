import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { createContainer } from "./container";
import { logger } from "./infrastructure/logger";

const DEFAULT_PORT = 3000;

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const { app, store } = createContainer({
  dbPath: fromHere("../../../data/db.json"),
  webDist: fromHere("../../web/dist"),
});
const port = Number(process.env.PORT ?? DEFAULT_PORT);
createServer(app).listen(port, "0.0.0.0", () => logger.info(`Busola server on http://localhost:${port}`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    store.flush();
    process.exit(0);
  });
}
