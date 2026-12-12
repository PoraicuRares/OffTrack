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
- [ ] Move `apps/server` off `@busola/engine: workspace:*` (npm) and delete the stale `packages/engine`
- [ ] Handle `contract` issues: one PR that updates `ARCHITECTURE.md` + types + all callers
- [ ] Add Android CI job when `android-core` M1 lands (`./gradlew ktlintCheck detekt test assembleDebug`)

## M2 — Integration (after engine M2, server M2, web-app M2)
- [ ] The server serves the web build (`apps/web/dist`) at `/` and `/demo`
- [ ] Demo flow 1 (§10) works against the real server
- [ ] Phone (android-platform M3) posts to the laptop server over LAN; city updates live (flow 2, 3)

## M3 — Polish (phase 6)
- [ ] `README.md`: screenshots, run instructions (laptop + phone on same Wi-Fi)
- [x] `docs/DEMO.md`: stage script for the 3 demo moments, with fallback buttons on `/demo` (draft; re-check after M2)
- [ ] 60-second backup video
