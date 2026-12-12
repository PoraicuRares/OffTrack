# Lane 02 — server (`apps/server`)

**Owns:** `apps/server/**`.
**Spec:** ARCHITECTURE §6, §13, §14 (server — its folder layout supersedes the file list in §3), §15 specs 13–14.
**Depends on:** `engine` M2 (`City`, `CityViewFactory`) and M3 (`Simulator`). Until then, write services against
the §14 names and test with small fakes inside `apps/server/test/`.
**Provides to others:** the HTTP/WS API exactly as in the §6 table (`web-app` and `android-*` use it).
**Rules:** no city math here — only calls into `@busola/engine`. zod at every edge. Errors via one middleware.

## M1 — Skeleton
- [x] `container.ts` (manual DI), `SystemClock`, `JsonFileStore` (data/db.json, debounced 500 ms, zod-validated load)
- [x] `GET /api/health`, `POST /api/users`, seed user `demo`, `errorMiddleware`
- [x] Serve `apps/web/dist` at `/` with SPA fallback when it exists; CORS open; `0.0.0.0:${PORT ?? 3000}`

## M2 — City and sessions
- [ ] `CityService`, `GET /api/users/:id/city`, `POST /api/sessions`, `GET /api/users/:id/sessions?day=`
- [ ] `WsCityEventPublisher`: `/ws?user_id=`, current city on connect, 4 msg/s throttle, Romanian `event` texts
- [ ] Spec 13 (supertest + ws client)

## M3 — Demo endpoints
- [ ] `DemoService`: `simulate` (cancellable run), `decision` (`drift20` / `leave` / `calm`), `reset`
- [ ] Spec 14: simulate emits ≥ 10 `city` messages and final `demo_progress` with `day = days`; new simulate cancels old
