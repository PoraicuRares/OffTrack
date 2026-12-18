<h1 align="center">OffTrack</h1>

<p align="center">
  <em>Your city only falls apart when your phone steals you from what you meant to do.</em>
</p>

<p align="center">
  <a href="#"><img alt="3rd place, Hermes Hackathon 2026" src="https://img.shields.io/badge/%F0%9F%A5%89%20Hermes%20Hackathon%202026-3rd%20place-CD7F32?style=for-the-badge"></a>
  <img alt="Android 7.0+" src="https://img.shields.io/badge/Android-7.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white">
  <img alt="Kotlin" src="https://img.shields.io/badge/Kotlin-Android-7F52FF?style=flat-square&logo=kotlin&logoColor=white">
  <img alt="React + three.js" src="https://img.shields.io/badge/React%20%2B%20three.js-3D%20city-149ECA?style=flat-square&logo=react&logoColor=white">
</p>

<p align="center">
  <img src="docs/images/hero.png" alt="OffTrack: a healthy city, a damaged city, a city at night and the daily summary" width="100%">
</p>

**OffTrack** is an Android app that does not count the minutes you spend on your phone. It notices the moments when you get lost in Instagram, asks you one question, and shows the answer as a living 3D city.

It won **3rd place at Hermes Hackathon 2026** (UBB Cluj, 11–13 December 2026, theme: *Digital wellbeing*).

## The idea

Most screen-time tools block you or shame you with a number. OffTrack works differently:

- **Messages are free.** Talking to friends is the point of a phone. Only feed and Reels time is counted.
- **It asks, it does not block.** After a few seconds of aimless scrolling, a single card appears: *"Are you done?"*
- **The feedback is a city, not a score.** Good decisions build houses. Reflexive scrolling cracks and collapses them. Overnight the city repairs itself, so there is no permanent punishment.
- **Friends see your island, not your habits.** You can visit each other's cities, but the Reels time is never shared.

<p align="center">
  <img src="docs/images/intervention-card.png" alt="The 'Are you done?' card shown over Instagram with three options" width="320">
</p>

The card offers **Done, I'm leaving** (takes you home and counts as a good decision), **Calm mode** (a timed block of feed and Reels) and **Stay 10 more minutes**.

## How it works

1. An Android **Accessibility Service** recognises which Instagram screen is open (feed, Reels, DM list, DM thread, a reel opened from a DM…). It reads only element ids, never the content.
2. A small set of **entry rules** decides what counts. Messages do not. The first reel opened from a DM does not. Leaving messages for the feed or Reels shows a one-time warning, then counting starts.
3. When you have been scrolling long enough, an **overlay card** asks *"Are you done?"*.
4. Visits and decisions are sent to the web app inside the same APK, which **rebuilds the city** from that history: same input, same city.

## The rules of the city

| Rule | Value |
|---|---|
| Counting | 1 point per 2 minutes of feed/Reels during the day, **1 point per minute at night** (23:00–05:00) |
| A building falls | every 15 points (30 minutes by day, 15 at night) |
| A building is built | every 3 good decisions (at most one counts per 30 minutes) |
| "Done, I'm leaving" | also removes 5 points |
| Sessions | under 10 seconds are ignored, a single visit counts at most 4 hours |
| Overnight repair (05:00) | one third of the damage after a good day (under 15 minutes), one sixth after a heavy day |
| The city | starts with 6 buildings, grows up to 61 |

**Calm mode** blocks feed, search, profile and Reels for 15 minutes to 4 hours (or a custom time). Messages stay free. A finished calm session counts as a good decision.

## Screens

<table>
  <tr>
    <td align="center"><img src="docs/images/city-damaged.png" width="210" alt="City with damage and smoke"><br><sub><b>City</b><br>damage, smoke, repairs</sub></td>
    <td align="center"><img src="docs/images/today.png" width="210" alt="Daily summary screen"><br><sub><b>Today</b><br>minutes, streak, last 7 days</sub></td>
    <td align="center"><img src="docs/images/calm-mode.png" width="210" alt="Calm mode screen"><br><sub><b>Calm mode</b><br>a break you choose</sub></td>
    <td align="center"><img src="docs/images/friends-1.png" width="210" alt="Friends' islands around your own city, each with its name and health"><br><sub><b>Friends</b><br>their islands next to yours</sub></td>
  </tr>
</table>

> The app interface is in Romanian.

## Architecture

Everything runs on the phone. The only server is optional (multiplayer).

```mermaid
flowchart LR
  subgraph Android["Android · Kotlin"]
    A[Accessibility service] --> B[Entry rules]
    B --> C[(Local store)]
    C --> D[MainActivity + WebView]
  end
  subgraph Web["Web app · React + three.js"]
    E[Hooks] --> F[Domain] --> G[Engine] --> H[3D scene]
  end
  D -- "events (JS)" --> E
  E -- AndroidBridge --> D
```

| Direction | Message | Carries |
|---|---|---|
| Kotlin → web | `reels-events` | feed and Reels visits (`start`, `end`) |
| Kotlin → web | `offtrack-decisions` | buttons pressed on the card (`leave`, `calm`) |
| Kotlin → web | `offtrack-guard` | when calm mode ends |
| web → Kotlin | `AndroidBridge.onAppReady()` | the page is ready, Kotlin sends the history |
| web → Kotlin | `AndroidBridge.onCardInfo()` | the text of the "Are you done?" card |
| web → Kotlin | `AndroidBridge.startGuard(minutes)` | starts calm mode |

The rules of the city live only in the web app (`apps/web/src/engine`, pure TypeScript). Kotlin transports data and shows the text the page gives it. The full design is in [`ARCHITECTURE.md`](ARCHITECTURE.md).

The 3D city is **100% procedural**: no model files. Houses, trees, ruins and decorations are generated from Three.js geometry, with about 20 building types, 12 skins and 5 ruin styles chosen deterministically from a seed.

## Tech stack

| Area | Technology |
|---|---|
| Android | Kotlin, Accessibility Service, `WindowManager` overlays, `WebView` + `WebViewAssetLoader`, `SharedPreferences` |
| Web | React 19, Vite 7, TypeScript, Tailwind CSS 4 |
| 3D | Three.js, React Three Fiber, drei |
| Multiplayer (optional) | Supabase REST and Auth (anonymous accounts, Row Level Security), no SDK |
| Tests | Vitest (web), JUnit 4 (Android) |
| Build | Gradle 9.6 with Android Gradle Plugin 9.5, npm |

## Privacy

- The app sees the **type of screen and the time**, not message content.
- History stays on the phone.
- For Friends, only a name and the numbers that draw your city are sent. **Reels time is never sent.**

## Getting started

### Web (laptop)

```bash
cd apps/web
npm install
npm run dev          # http://localhost:5173
npm run typecheck && npm test && npm run build
```

In the browser there is no phone data: use the **Dev** tab, which feeds simulated visits and decisions through the same rules.

### Android

```bash
scripts/build-android.sh   # builds the debug APK with the web app inside
scripts/run-android.sh     # builds, installs and launches on the connected phone
```

Then enable **OffTrack** in *Settings → Accessibility*. If you have an older build from before the rename, uninstall it first, otherwise the card appears twice.

**Optional self-heal.** If Android stops the accessibility service, the app can restart it after one adb grant (it lasts until uninstall). Use it on test devices only:

```bash
adb shell pm grant com.watermelonwere.offtrack android.permission.WRITE_SECURE_SETTINGS
```

### Friends (multiplayer)

Copy `apps/web/.env.example` to `apps/web/.env.local` and add your Supabase publishable key. Run `supabase/schema.sql` once in the SQL editor. Without it everything works except the Friends tab.

### Demo

In the **Dev** tab, *Start demo* plays nine days in about 70 seconds on the City tab. The script and backup plan are in [`docs/DEMO.md`](docs/DEMO.md) (Romanian).

## Repository layout

| Folder | Contents |
|---|---|
| `apps/web/src/engine` | the rules of the city, pure TypeScript (contracts in `types.ts` and `constants.ts`) |
| `apps/web/src/scene` | the procedural 3D city |
| `apps/web/src/friends` | anonymous accounts, friend codes, sync |
| `apps/web` | the Vite + React app |
| `apps/android` | the Kotlin app: accessibility service, overlays, calm mode |
| `supabase/schema.sql` | tables and access rules for Friends |

## Testing

```bash
cd apps/web && npm test         # 128 tests
cd apps/android && ./gradlew test   # 45 unit tests
```

## How we built it

Five people built OffTrack in about 18 hours. We split the work into six lanes (engine, 3D scene, web app, Android core, Android platform, integration), each owning its own folders, with two AI coding agents working on each lane in separate git worktrees. One document, [`ARCHITECTURE.md`](ARCHITECTURE.md), was the source of truth, and the shared contracts (`types.ts`, `constants.ts`, the bridge table) changed only through the integration lane. The working rules are in [`AGENTS.md`](AGENTS.md) and [`tasks/`](tasks/README.md).

## Team

Cezar, Andrei, Rareș, Danci and Chirilă.
