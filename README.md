# OffTrack

> „Orașul tău se strică doar când telefonul te fură de la ce voiai să faci.”

Hermes Hackathon 2026 · Digital wellbeing

## Ideea

**OffTrack** este o aplicație Android care nu numără minutele petrecute pe telefon,
ci momentele în care te pierzi în Instagram. Mesajele sunt libere. Timpul pe feed și pe Reels se cronometrează, iar după
câteva secunde apare o singură întrebare: **„Ai terminat?”**. Poți ieși, mai sta 10 minute sau porni **Modul calm**, un blocaj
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
- Accessibility overlays (`WindowManager`): cardul „Ai terminat?” și ecranul Modului calm
- `WebView`, `WebViewAssetLoader` și o punte JavaScript (`AndroidBridge`) între Kotlin și React
- Notificări Android, `BroadcastReceiver` (ecran stins, pornirea telefonului), `SharedPreferences`
- Supabase REST API și Auth (cont anonim, Row Level Security), pentru Prieteni, fără SDK

**Unelte de build:** Gradle 9.6 cu Android Gradle Plugin 9.5, npm. Android minim: 7.0 (API 24).

## Ce găsești în aplicație

| Tab | Ce face |
|---|---|
| **Oraș** | orașul 3D: sănătatea, clădirea următoare (3 decizii bune), smog, zi și noapte; butonul **Prieteni** arată insulele lor |
| **Azi** | minutele de azi, seria de zile bune 🔥 cu statistici, ziua pe ore, ultimele 7 zile, istoricul Reels și **Cum funcționează orașul?** (regulile) |
| **Prieteni** | numele tău, codul de 6 caractere, adaugi un prieten cu codul lui; orașele se actualizează la 5 secunde |
| **Mod calm** | pornești blocajul pentru cât alegi (15 min – 4 h) |
| **Dev** | doar pentru testare: demo pentru juriu, Reels și decizii simulate, oprirea Modului calm, ceas, viteză, cer, prieteni de test |

Regulile pe scurt: 30 de minute pe Reels dărâmă o clădire (noaptea, 23:00–05:00, doar 15). Trei decizii bune
(„Gata, ies” sau un Mod calm terminat) ridică una nouă. La 05:00 se repară o treime din oraș după o zi bună (sub 15 minute)
și o șesime după o zi grea.

## Rulare pe laptop

```bash
cd apps/web
npm install
npm run dev        # orașul la http://localhost:5173 (panoul leva: seed, clădiri, puncte, smog/frumusețe/stare)
npm run typecheck && npm test && npm run build
```

În browser nu vin date de pe telefon: folosește tab-ul **Dev**. Modul calm se poate porni și aici, dar doar se simulează.

**Prieteni (multiplayer):** copiază `apps/web/.env.example` în `apps/web/.env.local` și pune cheia publishable din
Supabase (Project Settings → API Keys). Schema bazei de date e în `supabase/schema.sql` (rulată o dată în SQL Editor).
Fără `.env.local`, tab-ul Prieteni spune că serverul nu e configurat; restul aplicației merge. Pe același laptop, un al
doilea utilizator înseamnă alt browser sau o fereastră incognito.

## Rulare pe telefon

```bash
scripts/build-android.sh   # doar construiește APK-ul, cu orașul web inclus
scripts/run-android.sh     # îl construiește, îl instalează și îl pornește pe telefonul conectat prin USB
```

Pornește apoi OffTrack la Setări → Accesibilitate. Dacă ai avut versiunea veche (de dinainte de numele OffTrack),
dezinstaleaz-o: altfel cardul „Ai terminat?” apare de două ori.

**Mod calm** (tab-ul Mod calm, sau **Mod calm · Alege timpul** pe cardul „Ai terminat?”): blocaj pe 15 min – 4 h pentru
feed, căutare, profil și Reels în Instagram. Mesajele rămân libere. Nu se oprește din Instagram sau din aplicație,
doar la expirare (sau din tab-ul Dev, la testare); ieșirea de urgență e oprirea serviciului de Accesibilitate.

**Self-heal (opțional):** dacă Android oprește serviciul de Accesibilitate, aplicația îl poate porni singură, numai
după ce primește o permisiune prin adb (o dată; rămâne până la dezinstalare):

```bash
adb shell pm grant com.watermelonwere.offtrack android.permission.WRITE_SECURE_SETTINGS
```

Îl repornește când deschizi aplicația și după repornirea telefonului. Cât timp permisiunea e dată, și un serviciu
oprit de tine din setări revine, deci pentru ieșirea de urgență din Modul calm retrage-o întâi (`pm revoke`, aceleași
argumente). Fără permisiune, aplicația arată cardul „OffTrack e oprită” cu buton spre setări.

## Demo pe scenă

Orașul și Prietenii merg de pe laptop (`npm run dev`) sau de pe telefon. În tab-ul **Dev**, **▶ Pornește demo** joacă
nouă zile în ~70 de secunde pe tab-ul Oraș, cu o bară care spune ce se întâmplă. Prietenii folosesc Supabase: planul
Free pune proiectul pe pauză după 7 zile fără activitate, deci verifică în panou înainte de demo.
Script complet și plan B: [`docs/DEMO.md`](docs/DEMO.md).

## Structura

| Folder | Ce conține |
|---|---|
| `apps/web/src/engine` | regulile orașului, TypeScript pur (contracte în `types.ts`, `constants.ts`), importat ca `@offtrack/engine` |
| `apps/web/src/scene` | orașul 3D (React Three Fiber, 100 % procedural); cum îl extinzi: `src/scene/README.md` |
| `apps/web/src/friends` | Prietenii: cont anonim, coduri, sincronizare cu Supabase |
| `apps/web` | aplicația Vite + React (npm) |
| `apps/android` | aplicația Kotlin (Accesibilitate, carduri peste Instagram, Mod calm) |
| `supabase/schema.sql` | tabelele și regulile de acces pentru Prieteni |

Lucru în paralel (agenți): [`AGENTS.md`](AGENTS.md) §3 și [`tasks/`](tasks/README.md).
