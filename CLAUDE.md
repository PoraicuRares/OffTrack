# CLAUDE.md — Busola

@AGENTS.md

## Claude Code specifics
- **Know your lane first.** The user's first message should name a lane (`engine`, `server`, `web-scene`,
  `web-app`, `android-core`, `android-platform`, `lead`). If it does not, ask once which lane you are; do not
  start editing without one. Then read `ARCHITECTURE.md` and your task file in `tasks/`.
- **Work in your own worktree** (AGENTS.md §3.3). If the session was started in the main checkout, create the
  worktree first and do all edits there.
- **Stay in your paths.** Before every commit run `git diff --name-only origin/main` and check that every file is
  in your lane's paths (AGENTS.md §3.1). Revert anything else.
- **Do not spawn sub-agents to do another lane's work.** Other lanes are other sessions.
- Talk to other lanes only through GitHub issues (`gh issue create --label lane:<lane>`), never by editing
  their files.
- Commands (npm, inside `apps/web`; the engine lives in `apps/web/src/engine`): `npm install`, `npm run dev`,
  `npm run typecheck`, `npm test`, `npm run build`. No pnpm, no workspaces, no eslint/prettier.
  Android: `cd apps/android && ./gradlew test`.
- Replies to the user: short, in the user's language. Code, comments, commits: English. UI text: Romanian (§16).
