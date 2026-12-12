# Lane 01 — engine (`packages/engine`)

**Owns:** `packages/engine/**` except the frozen `src/types.ts` and `src/constants.ts` (AGENTS.md §3.2).
**Spec:** ARCHITECTURE §4, §5, §13, §14 (engine), §15 specs 1–12.
**Provides to others:** everything exported from `src/index.ts`. Keep the names from §14 exactly — `server`,
`web-app` code against them before you are done.
**Rules:** pure TypeScript, no I/O, no `Date.now()` (inject `Clock`), immutable `City`, coverage ≥ 90 %.

## M1 — Points and decisions
- [ ] `CityConfig` (value object over `constants.ts`, overridable in tests), `Clock` interface, `DomainError`
- [ ] `PointsPolicy`, `DecisionPolicy`
- [ ] `City.create`, `applySession` (idempotent), `ruins`, `toState`/`fromState`
- [ ] Specs 1–9 as tests (same names as §15)

## M2 — Days, layout, view (unblocks `server` + `web-app`)
- [ ] `DayBoundary` (Europe/Bucharest, day starts 05:00) + `City.rollover` — specs 10, 11
- [ ] `SeededRandom` (mulberry32), `HexLayout`, `SlotPlanner` (variant keys from §8 "Look"), `CityViewFactory` — spec 12
- [ ] Scenario test: "2 h aimless day 1 → 60 pts (6 ruins of 6), next morning 30 pts (3 ruins)"
- [ ] Export all of the above from `src/index.ts`

## M3 — Simulator
- [ ] `SimulationProfile`, `DoomscrollProfile`, `RecoveryProfile`, `Simulator.run` — deterministic per seed
- [ ] Test: 30 doomscroll days ruins most buildings; 7 recovery days rebuilds; same seed → same output
