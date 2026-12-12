# Orașul 3D – brief pentru agent

> **Cum se aplică (decizie, varianta „hibrid”):** contractul rămâne `CityView` din `ARCHITECTURE.md` §4
> (clădiri, ruine, decizii, calculate de `@offtrack/engine`). Din acest brief preluăm tot aspectul vizual, camera,
> panoul leva și bridge-ul Android. Starea vizuală se numește `SceneState` (nu `CityState`, nume deja folosit
> de engine), nu conține `buildings` (vine din `CityView`) și e derivată în `web-app`. Detalii: ARCHITECTURE §8.
> Unde brieful și ARCHITECTURE diferă, ARCHITECTURE câștigă.
>
> **Actualizare (City v2):** traficul (mașinuțele) și clădirile-unealtă (Poșta, Paza, Șantier) au fost **scoase**
> din oraș, la fel `onToolClick`. `SceneState` = `{ smog, beauty, mood }` (`beauty` = flori, grădini, felinare,
> culori mai vii). Orașul are 61 de sloturi (4 inele), ~20 de tipuri de clădiri cu 12 „skin-uri”, niveluri de
> dezvoltare 0–3 și ruine pe 16 stadii de distrugere (0–15) în 5 stiluri, toate fixe per utilizator.
> Nu mai există server (decizie ulterioară): orașul rulează pe telefon, vezi ARCHITECTURE §6.
> Secțiunile de mai jos despre traffic/tools sunt doar istorice. Cum se extinde: `apps/web/src/scene/README.md`.

## Ce construim
Componenta „oraș” a unei aplicații Android de digital well-being. Orașul reflectă obiceiurile digitale ale utilizatorului: scroll fără scop → smog, multe notificări → trafic, sesiuni de focus → clădiri noi. Orașul DOAR afișează o stare primită din afară. NU calculează nimic despre utilizator (asta face motorul altui coleg).

Rulează ca aplicație web într-un WebView din aplicația Android (Kotlin). Se dezvoltă și se testează în browser.

## Stil vizual
- 3D procedural low-poly, stil joc mobil cozy (inspirat de „Land Builder” de pe App Store, dar NU identic).
- Văzut de sus, ca baza din Clash of Clans: cameră izometrică fixă.
- TOT conținutul vizual e generat din cod (geometrii Three.js). Fără modele externe, fără Blender, fără fișiere .glb.
- Forme simple: case = cub + prismă pentru acoperiș; copaci = con/icosaedru low-poly pe cilindru; mașini = câteva cuburi; felinare, bănci, flori.
- Paletă proprie, caldă: iarbă verde-cald, acoperișuri pastel (roșu-coral, albastru, galben), apă turcoaz. `flatShading: true` pentru aspect low-poly.
- Lumină caldă: o lumină direcțională (soare) cu umbre moi + lumină ambientală/hemisferică.

## Stack
- Vite + React + TypeScript
- three, @react-three/fiber, @react-three/drei
- leva (panou de debug cu slidere)
- Fără alte dependențe mari fără să întrebi.

## Grila (invizibilă)
- Grilă hexagonală cu coordonate axiale (q, r), conform ghidului Red Blob Games „Hexagonal Grids”.
- Hexagoanele NU se desenează niciodată. Sunt doar sloturi logice pentru plasarea obiectelor.
- Orașul se extinde în inele: inelul 0 = centrul, inelul 1 = 6 sloturi, inelul 2 = 12 etc.
- Fiecare slot are un tip: casă, copac, drum, parc, clădire-unealtă, gol.
- Obiectele se pun în centrul slotului, cu mică deviație și rotație aleatoare (din seed fix, ca orașul să arate la fel la fiecare încărcare).

## Terenul
- Teren continuu, fără hexagoane vizibile: o „insulă” de iarbă cu margine organică, rotunjită, care crește odată cu inelele deblocate.
- În jurul insulei: apă. Opțional, mici detalii (pietre, flori).
- Drumurile leagă clădirile (generate din grilă, desenate ca benzi netede, nu ca hexagoane).

## Camera și controalele
- OrthographicCamera, înclinată ~45° și rotită ~45° (vedere izometrică de sus).
- MapControls (drei): glisare + zoom (inclusiv pinch pe telefon), ROTIRE DEZACTIVATĂ.
- Limite de zoom și de glisare, ca utilizatorul să nu se piardă.

## Starea (contractul cu restul aplicației)
> Înlocuit de `SceneState` + `CityView`, vezi nota de sus și ARCHITECTURE §8. Textul original:

```ts
export type CityState = {
  smog: number;        // 0-100, scroll fără scop
  traffic: number;     // 0-100, notificări
  buildings: number;   // câte clădiri câștigate prin focus (determină și inelele deblocate)
  mood: "happy" | "neutral" | "tired" | "sad";
  tools: { posta: boolean; paza: boolean; santier: boolean };
};
```

- Expune global: `window.updateCity(state: CityState)`. Kotlin o apelează prin `evaluateJavascript`.
- Opțional, orașul trimite evenimente înapoi spre Kotlin (ex. click pe o clădire-unealtă) prin `window.AndroidBridge?.onToolClick(name)`. Funcționează și când bridge-ul lipsește (în browser).
- Starea implicită: un oraș frumos, curat, cu câteva clădiri.

## Cum reacționează orașul la stare (tranziții line, nu instant)
- **smog** 0→100: ceața (scene.fog) se îndesește; cerul trece de la albastru deschis la gri, apoi gri închis; culorile se desaturează; nori gri plutesc deasupra orașului (mai mulți și mai denși). La valori mari: copacii își pierd culoarea, felinarele se sting.
- **traffic** 0→100: mai multe mașinuțe pe drumuri (InstancedMesh), care se mișcă tot mai încet și se aglomerează la valori mari.
- **buildings**: fiecare clădire nouă apare într-un slot liber cu animație de „creștere” (scara 0 → 1 cu un mic bounce). Mai multe clădiri → se deblochează inelul următor și insula crește.
- **tools** (clădiri speciale, vizibile doar când sunt active):
  - posta → o clădire de poștă; când e activă, mașinile „intră” în ea și traficul scade vizual.
  - paza → un far care luminează și împinge norii de smog.
  - santier → o macara care lucrează în timpul sesiunii de focus.
- **mood**: doar opțional, o atmosferă generală (de ex. mai multă lumină caldă pe „happy”).

## Panoul de demo (Leva)
- Slidere pentru smog, traffic, buildings; selector pentru mood; bife pentru tools.
- Butoane de demo: „O zi bună”, „O săptămână de scroll”, „O lună de doomscroll” (animează valorile treptat, pentru prezentarea pe scenă).
- Panoul se poate ascunde (ex. cu `?demo=0` în URL).

## Performanță (rulează pe telefon, în WebView)
- `<Canvas dpr={[1, 2]}>`.
- InstancedMesh pentru obiectele repetate (copaci, mașini, flori).
- Reutilizează geometrii și materiale (nu le crea în fiecare frame).
- Umbre: o singură lumină cu umbre, shadow map de dimensiune moderată.
- Țintă: animație fluidă pe un telefon Android mediu.

## Structura proiectului
Vezi ARCHITECTURE §14 (`apps/web/src/scene/…`) și `tasks/03-web-scene.md`.
