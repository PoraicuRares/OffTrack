# OffTrack

> „Orașul tău se strică doar când telefonul te fură de la ce voiai să faci.”

Hermes Hackathon 2026 · Digital wellbeing

## Ideea

Busola este o aplicație Android (pe telefon apare cu numele **OffTrack**) care nu numără minutele petrecute pe telefon,
ci momentele în care te pierzi în Instagram. Mesajele sunt libere. Timpul pe feed și pe Reels se cronometrează, iar după
câteva secunde apare o singură întrebare: **„Ai terminat?”**. Poți ieși, mai sta 10 minute sau porni **Paza**, un blocaj
de 15 min – 4 h care lasă doar mesajele.

Feedbackul este un **oraș 3D**: deciziile bune construiesc clădiri, derularea din reflex le crapă și le dărâmă, iar
peste noapte orașul se repară. Cu prietenii poți vedea orașele unii altora.

Aplicația vede tipul ecranului și ora, nu conținutul mesajelor. Istoricul rămâne pe telefon; pentru Prieteni se trimit
pe server doar numele și cifrele care desenează orașul, niciodată timpii de pe Reels.

## Tehnologii folosite

**Limbaje:** Kotlin (aplicația Android), TypeScript / TSX (orașul și interfața), SQL (baza de date), Bash (scripturi).

**Framework-uri și biblioteci:**
- React 19 + Vite 7: interfața web, împachetată în APK
- Three.js cu React Three Fiber și drei: orașul 3D, generat 100 % din cod
- Tailwind CSS 4: stiluri · lucide-react: iconițe · leva: panou de reglaje pentru dezvoltare
- AndroidX (core-ktx, activity, lifecycle, webkit), Jetpack Compose (doar tema)
- Teste: Vitest (web), JUnit 4 (Android)

**API-uri:**
- Android Accessibility Service: recunoaște ecranele din Instagram
- Accessibility overlays (`WindowManager`): cardul „Ai terminat?” și ecranul Pazei
- `WebView`, `WebViewAssetLoader` și o punte JavaScript (`AndroidBridge`) între Kotlin și React
- Notificări Android, `BroadcastReceiver` (ecran stins, pornirea telefonului), `SharedPreferences`
- Supabase REST API și Auth (cont anonim, Row Level Security), pentru Prieteni, fără SDK

**Unelte de build:** Gradle 9.6 cu Android Gradle Plugin 9.5, npm. Android minim: 7.0 (API 24).

## Rulare

```bash
cd apps/web
npm install
npm run dev        # orașul la http://localhost:5173 (panoul leva: seed, clădiri, puncte, smog/frumusețe/stare)
npm run typecheck && npm test && npm run build
```

| Path | What |
|---|---|
| `apps/web/src/engine` | pure TS city rules (contracts in `types.ts`, `constants.ts`), imported as `@offtrack/engine` |
| `apps/web/src/scene` | the 3D city (React Three Fiber, 100 % procedural); how to extend: `src/scene/README.md` |
| `apps/web` | Vite + React app (npm) |
| `apps/android` | Kotlin app (Accessibility + overlays) |

**Paza** (tab-ul Paza, sau **Mod calm · Alege timpul** pe cardul „Ai terminat?”): blocaj pe 15 min – 4 h pentru
feed, căutare, profil și Reels în Instagram. Mesajele rămân libere. Nu se oprește din Instagram sau din aplicație,
doar la expirare; ieșirea de urgență e oprirea serviciului de Accesibilitate.

**Self-heal (opțional):** dacă Android oprește serviciul de Accesibilitate, aplicația îl poate porni singură, numai
după ce primește o permisiune prin adb (o dată; rămâne până la dezinstalare):

```bash
adb shell pm grant com.watermelonwere.offtrack android.permission.WRITE_SECURE_SETTINGS
```

Îl repornește când deschizi aplicația și după repornirea telefonului. Cât timp permisiunea e dată, și un serviciu
oprit de tine din setări revine, deci pentru ieșirea de urgență din Paza retrage-o întâi (`pm revoke`, aceleași
argumente). Fără permisiune, aplicația arată cardul „Busola e oprită” cu buton spre setări.

## Rulare pe scenă
Nu există server: orașul rulează în aplicație (și în browser, pe laptop). Pe laptop: `npm run dev` în `apps/web`,
apoi `http://localhost:5173` și tab-ul **Dev** (viteză ×10, Reels, decizii, ceas). Pe telefon: `scripts/run-android.sh`.
Prieteni (multiplayer): copiază `apps/web/.env.example` în `apps/web/.env.local` și pune cheia publishable din
Supabase (Project Settings → API Keys); schema bazei de date e în `supabase/schema.sql` (rulată o dată în SQL Editor).
Fără `.env.local`, tab-ul Prieteni spune că serverul nu e configurat. Planul Free pune proiectul pe pauză după 7 zile
fără activitate: verifică în panou înainte de demo.
Script complet și plan B: [`docs/DEMO.md`](docs/DEMO.md). Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
