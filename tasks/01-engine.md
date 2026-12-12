# Lane 01 — engine (`apps/web/src/engine`)

**Owns:** `apps/web/src/engine/**` except the frozen `types.ts` and `constants.ts` (AGENTS.md §3.2).
**Spec:** ARCHITECTURE §4, §5, §13, §14 (engine), §15 specs 1–12.
**Provides to others:** everything exported from `index.ts` (imported as `@busola/engine`). Keep the names from §14 exactly — `server`,
`web-app` code against them before you are done.
**Rules:** pure TypeScript, no I/O, no `Date.now()` (inject `Clock`), immutable `City`, coverage ≥ 90 %.

## M1 — Points and decisions
- [x] `CityConfig` (value object over `constants.ts`, overridable in tests), `Clock` interface, `DomainError`
- [x] `PointsPolicy`, `DecisionPolicy`
- [x] `City.create`, `applySession` (idempotent), `ruins`, `toState`/`fromState`
- [x] Specs 1–9 as tests (same names as §15)

## M2 — Days, layout, view (unblocks `server` + `web-app`)
- [x] `DayBoundary` (Europe/Bucharest, day starts 05:00) + `City.rollover` — specs 10, 11
- [x] `SeededRandom` (mulberry32), `HexLayout`, `SlotPlanner` (seed, level, damage per slot, §5 rule 6), `CityViewFactory` — spec 12
- [x] Scenario test: "2 h aimless day 1 → 60 pts (6 ruins of 6), next morning 30 pts (3 ruins)"
- [x] Export all of the above from `index.ts`

## M3 — Simulator
- [x] `SimulationProfile`, `DoomscrollProfile`, `RecoveryProfile`, `Simulator.run` — deterministic per seed
- [x] Test: 30 doomscroll days ruins most buildings; 7 recovery days rebuilds; same seed → same output
