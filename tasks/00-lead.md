# Lane 00 — lead / integrator

**Owns:** root configs, all `package.json` dependency lists, `pnpm-lock.yaml`, `.github/`, `ARCHITECTURE.md`,
`AGENTS.md`, `CLAUDE.md`, `tasks/README.md`, `docs/`, `README.md`.
**Role:** keep `main` green and demoable, review + merge PRs, apply contract changes, run the final integration.

## M0 — Scaffold (phase 1) ✅ done on `main`
- [x] pnpm workspaces, `tsconfig.base.json`, eslint + prettier, vitest, root scripts
- [x] CI workflow (lint → typecheck → test → build)
- [x] Frozen contracts: `packages/engine/src/types.ts`, `constants.ts`
- [x] Dependencies pre-declared in every `package.json` (avoids lockfile conflicts between lanes)
- [x] GitHub labels `lane:*`, `contract`

## M1 — Continuous (during the hackathon)
- [x] CI job `lanes` (`scripts/check-lane-paths.mjs`) enforces path ownership on every PR; PR template added
- [ ] Review PRs: CI green, specs from §15 present as tests
- [ ] Handle `contract` issues: one PR that updates `ARCHITECTURE.md` + types + all callers
- [ ] Add Android CI job when `android-core` M1 lands (`./gradlew ktlintCheck detekt test assembleDebug`)

## M2 — Integration (after engine M2, server M2, web-app M2)
- [ ] `pnpm build && pnpm start` serves the city at `/` and `/demo` from the server
- [ ] Demo flow 1 (§10) works against the real server
- [ ] Phone (android-platform M3) posts to the laptop server over LAN; city updates live (flow 2, 3)

## M3 — Polish (phase 6)
- [ ] `README.md`: screenshots, run instructions (laptop + phone on same Wi-Fi)
- [x] `docs/DEMO.md`: stage script for the 3 demo moments, with fallback buttons on `/demo` (draft; re-check after M2)
- [ ] 60-second backup video
