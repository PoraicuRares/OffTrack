# Tasks — parallel agent lanes

Read `AGENTS.md` §3 first. One agent = one lane = one task file = one worktree.

| # | Lane | Can start | Waits for |
|---|---|---|---|
| 00 | `lead` | now | — (merges PRs, owns contracts) |
| 01 | `engine` | now | — |
| 02 | `server` | now (against §14 interfaces + stub engine in tests) | engine M2 for real wiring |
| 03 | `web-scene` | now (fixture `CityView`s) | — |
| 04 | `web-app` | now (fixture client) | engine M2 for `MockCityClient`, web-scene M1 for the real scene |
| 05 | `android-core` | now | — |
| 06 | `android-platform` | now (M0 needs only a phone) | android-core M1 (Gradle skeleton) for code |

```
engine ──► server ──┐
   │                ├──► lead: integration + demo (phase 6)
   └──► web-app ◄── web-scene
android-core ──► android-platform ──┘
```

## Starting an agent (Claude Code)

From the main checkout:
```bash
git fetch origin
git worktree add ../busola-engine -b engine/m1 origin/main
cd ../busola-engine/apps/web && npm install && cd ../.. && claude
```
First message to the agent:
> You are the **engine** lane. Read AGENTS.md, ARCHITECTURE.md and tasks/01-engine.md, then do the next
> unchecked milestone. Stay in your paths, open a PR when the milestone is green.

Other tools (Codex, Cursor, …) read `AGENTS.md` directly; give them the same first message.
