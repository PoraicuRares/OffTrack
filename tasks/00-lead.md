# Lane 00 — lead / integrator

**Owns:** root files, all `package.json` dependency lists + `package-lock.json`s, `.github/`, `ARCHITECTURE.md`,
`AGENTS.md`, `CLAUDE.md`, `tasks/README.md`, `docs/`, `README.md`.
**Role:** keep `main` green and demoable, review + merge PRs, apply contract changes, run the final integration.

## M0 — Scaffold (phase 1) ✅ done on `main`
- [x] Scaffold (later changed by the team: no pnpm/workspaces, no eslint/prettier, no CI; npm in `apps/web`,
      engine inlined in `apps/web/src/engine`)
- [x] Frozen contracts: `apps/web/src/engine/types.ts`, `constants.ts`
- [x] Dependencies pre-declared in every `package.json` (avoids lockfile conflicts between lanes)
- [x] GitHub labels `lane:*`, `contract`

## M1 — Continuous (during the hackathon)
- [x] PR template added (the `lanes` CI check was removed with CI; lanes check their paths by hand)
- [ ] Review PRs: typecheck/test/build green, specs from §15 present as tests
- [x] City v2 (`lead/city-v2`): contract `SlotView { seed, level, damage }`, 61 slots; scene rewritten (tasks/03)
- [x] Server removed (`apps/server`, `packages/engine`, task 02): no multiplayer for now, the city runs on the phone (ARCHITECTURE §6)
- [ ] Handle `contract` issues: one PR that updates `ARCHITECTURE.md` + types + all callers

## M2 — Integration (after engine M2, web-app M2)
- [ ] Demo flow 1 (§10) works on `/demo` in a browser and in the app
- [ ] Phone → page bridge: `SessionSummary` snapshots reach the web, the city updates live (flow 2, 3); city saved in `localStorage`

## M3 — Polish (phase 6)
- [ ] `README.md`: screenshots, run instructions (browser + Android app)
- [x] `docs/DEMO.md`: stage script for the 3 demo moments, with fallback buttons on `/demo` (draft; re-check after M2)
- [ ] 60-second backup video
