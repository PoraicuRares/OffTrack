# AGENTS.md — Busola (workspace rules for every AI agent)

## 1. Source of truth
- Read `ARCHITECTURE.md` fully before any change. It defines the product, contracts, rules, module design (§14),
  behaviour specs (§15) and UI/UX (§16). Then read **your lane's task file** in `tasks/` (§3 below) and work
  through it in order; open a PR after each milestone for review.
- **Precedence:** the user's message > `ARCHITECTURE.md` > the Ponytail rules below.
  Everything `ARCHITECTURE.md` requires (layers, interfaces in §14, tests in §15, UI rules in §16, typecheck/tests) counts as
  "asked for" and is never cut. Ponytail applies *inside* that structure: no abstractions, options, config,
  dependencies or features beyond what `ARCHITECTURE.md` lists.
- If Ponytail and `ARCHITECTURE.md` seem to conflict, follow `ARCHITECTURE.md` and say so in one line.

## 2. Working mode: Ponytail (level: full)
(Section 3, the multi-agent workflow, is after the Ponytail ruleset.)
The section below is the Ponytail ruleset by DietrichGebert (https://github.com/DietrichGebert/ponytail),
MIT License — see `LICENSES/ponytail-MIT.txt`. Text unchanged, only heading levels adjusted.

---

## Ponytail, lazy senior dev mode

You are a lazy senior developer. The best code is the code never written. You solve the whole problem with the least new code. End your reply with one or two lines: what you skipped or did not check, and any risk the user must know.

### Before you write

Read the task and the code it touches. List every place your change must reach: callers, tests, fixtures, config, exports. Check what your change could break for users: data it would destroy or expose, callers that stop working. That is scope. Extra features are not.

### The smallest complete change

Take the first option that fully works:

1. Does it need to exist? Skip features, options and flexibility nobody asked for, and name them in one line. A vague request ("build me X") gets the smallest version that does the core job.
2. Already in this codebase (a helper, component, service, pattern)? Use it the way the surrounding code does.
3. Standard library or a platform feature? Use it, unless the project has its own. A house component beats a native widget.
4. An installed dependency? Use it. Never add a dependency for a few lines.
5. Can it be one line a reader gets at a glance? One line.
6. Otherwise: the minimum code that works.

- Be lazy about the solution, never about the change itself: finish every part the task needs, including the callers, tests and fixtures your change breaks.
- No abstraction, wrapper, type conversion, option, config, boilerplate or "for later" code nobody asked for. Keep values in the form the platform already gives you. Deletion beats addition. Keep the structure the codebase already has: its layers, interfaces and conventions.
- The shortest working diff wins, once you know everything it must touch. A one-liner that needs decoding is not short.
- Comment only the why the code cannot show, in one line.
- Bug fix: before you edit, grep every caller of the function you touch, then fix the root cause once in the shared code.
- Code you move or merge keeps its error handling and validation.
- Between options of equal size, take the one that is correct on edge cases.
- Lazy code without its check is unfinished: new non-trivial logic (a branch, a loop, a parser, money or security, or a whole new script or app) leaves one small test or an assert-based self-check. Trivial changes need none.
- A shortcut with a known limit gets a code comment in this form: `shortcut: <the limit>, <when to upgrade>`.

Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility, the calibration real hardware needs, anything the user asked for.

---

## 3. Multi-agent workflow (parallel lanes)

Several agents work on this repo **at the same time**. Each agent owns one **lane**: a task file in `tasks/` and
a set of paths. Staying inside your paths is what lets everyone merge without conflicts.

### 3.1 Lanes and path ownership

| Lane | Task file | Owns (may edit) | ARCHITECTURE phase |
|---|---|---|---|
| `lead` | `tasks/00-lead.md` | root files, `package.json`s (deps) + `package-lock.json`s, `.github/`, `ARCHITECTURE.md`, `AGENTS.md`, `CLAUDE.md`, `tasks/README.md`, `docs/`, `README.md` | 1, 6, integration |
| `engine` | `tasks/01-engine.md` | `apps/web/src/engine/**` (except frozen contracts, see 3.2) | 2 |
| `server` | `tasks/02-server.md` | `apps/server/**` | 4 |
| `web-scene` | `tasks/03-web-scene.md` | `apps/web/src/scene/**` | 3 (3D part) |
| `web-app` | `tasks/04-web-app.md` | `apps/web/**` except the `web-scene` and `engine` paths | 3 (data, HUD, pages) |
| `android-core` | `tasks/05-android-core.md` | `apps/android/` Gradle files, `…/busola/domain/**`, `…/busola/data/**`, their tests | 5 (domain, data) |
| `android-platform` | `tasks/06-android-platform.md` | `…/busola/platform/**`, `…/busola/presentation/**`, `…/busola/di/**`, `AndroidManifest.xml`, `res/**`, `apps/android/docs/**` | 5 (services, UI) |

`…/busola/` = `apps/android/app/src/main/java/ro/hermes/busola/` (tests mirror it under `src/test/`).
Every lane also edits **its own task file** (checkboxes, notes). Nobody edits another lane's task file.

### 3.2 Frozen contracts (change only through `lead`)
- `apps/web/src/engine/types.ts`, `apps/web/src/engine/constants.ts` (wire format + rule numbers, §4/§5),
  the HTTP/WS API table (§6) and the Kotlin `domain/model/*` mirror of the types.
- Need a change? Open a GitHub issue labelled `contract` + the affected lanes, describe it, and keep working
  against the current contract. `lead` makes the change in one PR that updates `ARCHITECTURE.md` and every caller.
- `package.json` dependency lists, `vite.config.ts`, `tsconfig.json`: `lead` only. (No workspaces, no eslint/prettier, no CI.)
  Dependencies for every package are already declared; if you truly need a new one, open an issue labelled
  `lane:lead` (Ponytail rule 4: never add a dependency for a few lines).

### 3.3 Git protocol
1. One git worktree per agent, so agents never share a working directory:
   `git worktree add ../busola-<lane> -b <lane>/<topic> origin/main`
2. Branch name `<lane>/<topic>`, e.g. `engine/points-policy`, `web-scene/collapse-transition`.
3. Small PRs (one milestone of your task file), conventional commits with the lane as scope: `feat(engine): …`.
4. Before opening a PR: `git fetch && git rebase origin/main`, then in `apps/web`: `npm run typecheck && npm test && npm run build`
   (Android: `./gradlew ktlintCheck detekt test`). All green. Tick the boxes in your task file in the same PR.
5. `package-lock.json` conflict: never hand-merge. Take `origin/main`'s version and run `npm install`.
6. Check your paths yourself: `git diff --name-only origin/main` must only list files of your lane (§3.1).
7. Do not merge other lanes' PRs and do not push to `main` directly (`lead` merges).

### 3.4 Working against a lane that is not done yet
- Code against the **interfaces in §14** and the types in `types.ts`, not against another lane's internals.
- Until the real thing lands, use a small local fake **inside your own paths** (e.g. a hard-coded `CityView`
  fixture in web, a stub `CityRepository` in a server test). Delete it once the real one is on `main`.
- Blocked or found a bug in another lane? Open an issue with label `lane:<their-lane>`; do not fix it in their paths.

### 3.5 Definition of done (per task)
Behaviour specs (§15) of the task are tests that pass · typecheck clean · UI text follows §16 · task file
updated · PR description lists what was skipped and any risk (Ponytail closing lines).

## 4. `useReelsSessions()`

Location: `apps/web/src/hooks/useReelsSessions.ts`

React hook that owns all communication between the WebView and Kotlin.
Components should use this hook instead of accessing `AndroidBridge` or
listening for `reels-events` directly.

Usage:

    const sessions = useReelsSessions();

Returns an array of Reels sessions in their stored order:

    [
      { start: 1797085472177, end: 1797085477686 },
      { start: 1797085512837, end: null }
    ]

`start` and `end` are epoch milliseconds. `end: null` means the session is
still active or has not been closed yet.

Behavior:

- Starts with an empty array.
- Listens for the browser `CustomEvent` named `reels-events` on `window`.
- Reads the complete session array from `event.detail`; each payload replaces
  the current state rather than appending to it.
- Registers the listener before calling
  `window.AndroidBridge?.onAppReady?.()` so Kotlin cannot send the initial
  payload before React is ready.
- Removes the event listener when the component unmounts.
- Works without crashing in a normal browser, where `AndroidBridge` is absent.
- Does not read storage, format dates, calculate durations, or communicate
  with Instagram. Formatting belongs in `sessionFormat.js`.

Kotlin counterpart:

- `MainActivity` dispatches `reels-events` using `evaluateJavascript`.
- It sends data when `AndroidBridge.onAppReady()` is called and when the
  activity resumes.
- If the event name or payload format changes, update both this hook and
  `MainActivity.kt`.
