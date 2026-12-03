# DentAtlas — specificație tehnică (contract între module)

> Document de lucru pentru toți cei care implementează părți ale aplicației. Codul, identificatorii și comentariile sunt în **engleză**; **tot textul vizibil pentru utilizator este în română** (cu diacritice corecte: ă, â, î, ș, ț — cu virgulă dedesubt, nu sedilă).

---

## 1. Produsul

**DentAtlas** este un landing page modern și interactiv pentru vizualizarea danturii umane:

* **toată dantura** (32 dinți permanenți sau 20 temporari) este afișată 3D, frumos așezată pe cele două arcade (maxilar și mandibulă);
* **click pe un dinte** deschide un panou de detalii cu modelul 3D al dintelui în **secțiune**, cu straturile anatomice (smalț, dentină, pulpă, nervi, vase de sânge, cement, ligament parodontal, os alveolar, gingie) care pot fi pornite/oprite, mod „raze X”, plus o **secțiune anatomică 2D** etichetată și toate informațiile despre dinte;
* secțiuni educaționale: straturile dintelui (scrollytelling), tipurile de dinți, sistemele de numerotare (cu odontogramă), curiozități, quiz.

Stack: **ASP.NET Core 10 (C#)** – API REST + servirea SPA-ului; **React 19 + TypeScript + Vite 8 + Three.js 0.187** în frontend.

---

## 2. Structura proiectului și proprietarii

```
DentalAtlas/
├─ DentalAtlas.slnx
├─ docs/SPEC.md                    ← acest document
├─ src/DentalAtlas.Api/            ← backend C# (minimal APIs)
│  ├─ Models/ Data/ Services/ Endpoints/
│  ├─ Program.cs
│  └─ wwwroot/                     ← GENERAT de `npm run build` din frontend (nu se editează manual)
├─ tests/DentalAtlas.Tests/        ← xUnit (integritatea datelor + teste API cu WebApplicationFactory)
└─ frontend/
   ├─ index.html  vite.config.ts  package.json
   ├─ scripts/shot.mjs             ← capturi de ecran headless (Playwright + Chrome, WebGL)
   ├─ scripts/mock-api.mjs         ← API simulat pentru dezvoltare doar-frontend (port 5090)
   ├─ dev/                         ← pagini de test vizual (NU intră în build-ul de producție)
   └─ src/
      ├─ main.tsx  App.tsx  types.ts
      ├─ api/client.ts  api/hooks.ts
      ├─ state/store.ts
      ├─ lib/teeth.ts
      ├─ styles/tokens.css  styles/base.css
      ├─ three/palette.ts
      ├─ three/geometry/           ← motorul de geometrie SDF (fără React, fără DOM) + worker
      ├─ three/…                   ← scenele Three.js (ArchScene, ToothViewer, section renderer)
      └─ components/
         ├─ layout/ (Navbar, Footer)   hero/ (Hero)   explorer/ (ExplorerSection, Odontogram, toolbar…)
         ├─ drawer/ (ToothDrawer …)    sections/ (Anatomy, ToothTypes, Numbering, Facts, Quiz)
         ├─ three/ (ArchCanvas, ToothViewer3D, ToothSection2D — wrapper-e React peste scenele 3D)
         └─ ui/ (primitive reutilizabile)
```

**Reguli de proprietate**: fiecare agent modifică doar fișierele/folderele care îi sunt atribuite în sarcină. Fișierele comune (`types.ts`, `api/*`, `state/store.ts`, `lib/teeth.ts`, `three/palette.ts`, `vite.config.ts`, `package.json`) **nu se modifică**; dacă e nevoie de ceva în plus, se creează un modul nou în folderul propriu. **Nu se adaugă dependențe npm/NuGet** (sunt deja instalate: `three`, `@types/three`, `lucide-react`, `@fontsource-variable/inter`, `@fontsource-variable/sora`, `vitest`, `playwright-core`).

---

## 3. Convenții

* TypeScript strict; `erasableSyntaxOnly` este activ ⇒ **fără `enum`, `namespace`, parameter properties** — folosiți uniuni de string-uri și obiecte `as const`.
* Importurile de tipuri cu `import type` (`verbatimModuleSyntax`).
* React: componente funcționale + hooks; fiecare componentă are CSS-ul alături (`Hero.tsx` + `Hero.css`, importat în componentă). Clase CSS cu prefix per componentă (`.hero__title`) ca să nu existe coliziuni.
* Iconițe: `lucide-react`.
* Componentele 3D grele se încarcă **lazy** (`React.lazy(() => import('../three/ArchCanvas'))` + `<Suspense fallback={…skeleton…}>`), ca landing page-ul să apară instant.
* Accesibilitate: butoane reale, `aria-label`-uri în română, focus vizibil, `Esc` închide panoul, `prefers-reduced-motion` respectat (fără auto-rotire / animații de intrare).
* Responsive: 360 px → 1920 px. Pe mobil panoul de detalii devine full-screen.

---

## 4. Contractul API (backend → frontend)

Toate răspunsurile sunt JSON, **camelCase**, enum-urile sunt **string-uri kebab-case-lower** (`"permanent"`, `"upper"`, `"central-incisor"`, `"pdl"`). Câmpurile `null` sunt permise acolo unde tipul TS are `| null`. Tipurile exacte sunt în `frontend/src/types.ts` — **sursa de adevăr**.

### 4.1 Endpoint-uri

| Metodă & rută | Răspuns | Note |
|---|---|---|
| `GET /api/teeth?dentition=permanent\|primary\|all` | `Tooth[]` | implicit `permanent`; sortat crescător după `fdi`; valoare invalidă ⇒ 400 ProblemDetails |
| `GET /api/teeth/{fdi:int}` | `Tooth` | 404 ProblemDetails dacă nu există |
| `GET /api/layers` | `ToothLayer[]` | 9 elemente, sortate după `order` (1 = gingie … 9 = nervi) |
| `GET /api/layers/{key}` | `ToothLayer` | 404 dacă nu există |
| `GET /api/overview` | `Overview` | statistici, tipuri de dinți, curiozități, sisteme de numerotare |
| `GET /api/quiz?count=8&seed=` | `QuizQuestion[]` | eșantion aleator de `count` (1…total, implicit 8); `seed` opțional ⇒ determinist |
| `GET /api/health` | `{ status: "ok", version }` | |
| `GET /openapi/v1.json` | document OpenAPI | |
| orice altă rută non-`/api` | `index.html` (SPA fallback) | fișiere statice din `wwwroot` |

Port dezvoltare backend: **http://localhost:5080** (`launchSettings.json`, profilul `http`).

### 4.2 Dinții (`Tooth`)

* **Permanenți**: 32 — cadranele FDI 1 (sus-dreapta), 2 (sus-stânga), 3 (jos-stânga), 4 (jos-dreapta), pozițiile 1–8 de la linia mediană: 1 incisiv central, 2 incisiv lateral, 3 canin, 4 primul premolar, 5 al doilea premolar, 6 primul molar, 7 al doilea molar, 8 al treilea molar (măseaua de minte).
* **Temporari** (de lapte): 20 — cadranele 5, 6, 7, 8 (aceeași ordine), pozițiile 1–5: incisiv central, incisiv lateral, canin, primul molar, al doilea molar (`kind`: `central-incisor`, `lateral-incisor`, `canine`, `first-molar`, `second-molar`).
* **Universal (ADA)**: permanenți 1–32 începând cu 18 (=1) → 11 (=8), 21 (=9) → 28 (=16), 38 (=17) → 31 (=24), 41 (=25) → 48 (=32). Formule: Q1: `9−p`, Q2: `8+p`, Q3: `25−p`, Q4: `24+p`. Temporari A–T: Q5: litera `5−p` (55=A … 51=E), Q6: `4+p` (61=F … 65=J), Q7: `15−p` (75=K … 71=O), Q8: `14+p` (81=P … 85=T) (indice 0 = A).
* **Palmer**: sus-dreapta `n┘`, sus-stânga `└n`, jos-dreapta `n┐`, jos-stânga `┌n`; `n` = 1–8 (permanenți) sau A–E (temporari, A = incisivul central).
* `side` = partea **pacientului**. `name` = „{shortName} {superior|inferior} {drept|stâng}”, ex. „Primul molar superior drept”; pentru temporari „Incisiv central temporar superior drept”.
* `dimensions` în mm (medii tip Wheeler/Ash); `totalLength ≈ crownHeight + rootLength`.
* `roots.count` – configurația tipică: superiori: incisivi/canin 1, primul premolar 2 (vestibulară + palatinală), al doilea premolar 1, molari 3 (MV, DV, palatinală); inferiori: incisivi/canin/premolari 1, molari 2 (mezială + distală). Temporari: incisivi/canini 1, molari superiori 3, molari inferiori 2.
* `cusps.count`: incisivi 0 (margine incizală), canini 1, premolari superiori 2, primul premolar inferior 2, al doilea premolar inferior 3 (forma cu 3 cuspizi), primul molar superior 4 (+ tuberculul Carabelli menționat în text), al doilea molar superior 4, al treilea molar superior 3, primul molar inferior 5, al doilea molar inferior 4, al treilea molar inferior 4–5 (folosiți 4); temporari: canin 1, primul molar superior 3, al doilea molar superior 4, primul molar inferior 4, al doilea molar inferior 5.
* `layerNotes`: specificul straturilor pentru acel dinte (ex. grosimea smalțului, forma camerei pulpare, numărul canalelor, inervația — nervii alveolari superiori anteriori/mijlocii/posteriori pentru maxilar, nervul alveolar inferior pentru mandibulă).
* Texte: descriere 2–4 propoziții, 2–4 funcții, 2–4 note clinice, o curiozitate — **conținut real, corect științific**, scris natural în română.

### 4.3 Straturile (`ToothLayer`)

| order | key | name | category | color |
|---|---|---|---|---|
| 1 | `gingiva` | Gingie | support | `#e7848f` |
| 2 | `bone` | Os alveolar | support | `#d8c8ad` |
| 3 | `pdl` | Ligament parodontal | support | `#f4a7b9` |
| 4 | `cementum` | Cement | hard | `#cfae72` |
| 5 | `enamel` | Smalț | hard | `#f4f0e6` |
| 6 | `dentin` | Dentină | hard | `#e9c98b` |
| 7 | `pulp` | Pulpă dentară | soft | `#ef6f7f` |
| 8 | `vessels` | Vase de sânge | soft | `#e5484d` |
| 9 | `nerves` | Nervi | soft | `#ffd54a` |

### 4.4 Overview și quiz

* `Overview.stats` 4 elemente; `toothTypes` 4 (incisor, canine, premolar, molar) cu numărul în dentiția permanentă (8, 4, 8, 12) și temporară (8, 4, 0, 8); `facts` 6–9; `numberingSystems` 3 (fdi, universal, palmer) cu exemplul pentru primul molar superior drept (`16`, `3`, `6┘`).
* Quiz: minimum 20 de întrebări corecte științific, 4 variante, `correctIndex` 0–3, explicație de 1–2 propoziții, categorii: „Anatomie”, „Straturi”, „Erupție”, „Numerotare”, „Funcții”.

---

## 5. Arhitectura frontend

### 5.1 Pornire

`main.tsx` importă fonturile, `tokens.css`, `base.css`, apelează `prefetchCoreData()` și `initUrlSync()` (deep-link `?dinte=16`), apoi randează `<App/>`.

### 5.2 Store global (`state/store.ts`) — deja implementat

`useAppStore(selector, isEqual?)` pentru citire, `store.*` pentru scriere. Stare: `dentition`, `numbering`, `selectedFdi` (≠ null ⇒ panoul de detalii e deschis), `hoveredFdi`, `typeFilter`, `explorer { showGums, showLabels, jawOpen, view, viewNonce }`, `layers: Record<LayerKey, boolean>`, `activeLayer`, `viewer { xray, cut, cutOffset, autoRotate }`. Acțiuni: `setDentition`, `setNumbering`, `selectTooth`, `hoverTooth`, `setTypeFilter`, `setExplorer`, `setView`, `setLayer`, `toggleLayer`, `setAllLayers`, `showOnlyLayers`, `resetLayers`, `setActiveLayer`, `setViewer`, `resetViewer`. Hook de automatizare: `window.__dental.store`.

### 5.3 Date (`api/hooks.ts`) — deja implementat

`useAllTeeth()`, `useTeeth(dentition)`, `useTooth(fdi)`, `useLayers()`, `useLayerMap()`, `useOverview()`, `useQuiz(count)` → `{ data, error, loading, reload }`. Fiecare resursă se cere o singură dată (cache la nivel de modul). Orice componentă care afișează date tratează stările **loading** (skeleton) și **error** (mesaj în română + buton „Reîncearcă”).

### 5.4 Utilitare (`lib/teeth.ts`, `three/palette.ts`) — deja implementate

`toothNumber(tooth, system)`, `chartRows`, `chartOrder`, `adjacentTooth`, `locationLabel`, `mm()`, `TYPE_LABELS`, `JAW_LABELS`, `NUMBERING_LABELS`; `LAYER_KEYS`, `LAYER_COLORS`, `LAYER_LABELS`, `LAYER_CATEGORY`, `SUPPORT_LAYERS`, `ARTERY_COLOR`, `VEIN_COLOR`, `TOOTH_SURFACE_COLOR`, `GUM_COLOR`, `TYPE_COLORS`, `HIGHLIGHT_COLOR`.

### 5.5 Structura paginii (`App.tsx` — compoziție fixă)

1. **Navbar** (sticky, glass la scroll): logo DentAtlas (iconiță dinte SVG), linkuri către secțiuni (Explorează, Anatomie, Tipuri, Numerotare, Quiz), CTA „Începe explorarea”, meniu hamburger pe mobil, link activ după secțiunea vizibilă.
2. **Hero** `#acasa`: headline mare, subtitlu, 2 CTA-uri, mini-statistici; în dreapta un dinte 3D în mod `showcase` (`ToothViewer3D mode="showcase"`, primul molar inferior sau superior), cu glow-uri și fundal atmosferic.
3. **ExplorerSection** `#explorare`: titlu, bară de unelte (dentiție permanentă/temporară, sistem de numerotare, filtru pe tip, vederi predefinite, deschiderea gurii, gingie on/off, etichete on/off, comutator „3D / Odontogramă”), canvas mare `ArchCanvas` (min. ~70vh desktop), tooltip la hover, legendă, indiciu „Click pe un dinte pentru detalii”.
4. **AnatomySection** `#anatomie`: „Straturile unui dinte” — ilustrație lipicioasă (`ToothSection2D`, `highlightLayer` = stratul curent) + carduri pentru fiecare strat care se derulează (scrollytelling), cu date din `/api/layers`.
5. **ToothTypesSection** `#tipuri`: 4 carduri (incisivi, canini, premolari, molari) cu siluete SVG, număr, funcție, formă; click ⇒ filtrează exploratorul (`store.setTypeFilter`) și derulează la `#explorare`.
6. **NumberingSection** `#numerotare`: explică FDI / Universal / Palmer, comutator de sistem, `Odontogram` mare interactivă (click ⇒ deschide panoul de detalii).
7. **FactsSection** `#curiozitati`: grilă bento cu statistici animate (count-up) și curiozități din `/api/overview`.
8. **QuizSection** `#quiz`: quiz cu o întrebare pe ecran, feedback imediat + explicație, scor final, „Încearcă din nou” (set nou).
9. **Footer**: disclaimer („Conținut educațional — nu înlocuiește consultul medical de specialitate”), tehnologii, linkuri.
10. **ToothDrawer** (overlay global, deschis când `selectedFdi != null`).

### 5.6 Panoul de detalii (`ToothDrawer`) și odontograma

* Panou din dreapta, lățime `min(1120px, 100vw)`, fundal glass întunecat, backdrop care închide la click, `role="dialog"`, `aria-modal`, focus trap, `Esc` închide, `←/→` dintele anterior/următor (`adjacentTooth`), blocarea scroll-ului paginii (`body.no-scroll`).
* Antet: nume, insigne FDI / Universal / Palmer, tip (culoare tip), localizare, butoane anterior/următor, închidere.
* Stânga (vizualizare): taburi **„3D”** (`ToothViewer3D mode="interactive"`) și **„Secțiune 2D”** (`ToothSection2D`); bara vizualizatorului: secțiune (fără / vestibulo-orală / mezio-distală), slider poziție secțiune (`viewer.cutOffset`), raze X, auto-rotire, reset.
* Dreapta (informații): lista straturilor cu culoare, comutator vizibilitate (ochi), hover ⇒ `setActiveLayer`, expandare cu descrierea stratului + nota specifică dintelui (`layerNotes`); presetări rapide („Toate straturile”, „Doar țesuturile dure”, „Pulpă, nervi și vase”); carduri cu dimensiuni, rădăcini/canale, cuspizi, erupție/formare rădăcină/exfoliere (cronologie), funcții, note clinice, curiozitate.
* `Odontogram` (în `components/explorer/Odontogram.tsx`): contract în fișier — butoane `data-fdi`, ordine de diagramă, navigare din tastatură.

---

## 6. Motorul 3D

### 6.1 Convenția de coordonate (spațiul local al dintelui)

Unități: **milimetri**. Origine: centrul secțiunii la **joncțiunea smalț–cement (CEJ)**. **+Y = ocluzal/incizal** (spre coroană), −Y spre apexul rădăcinii. **+X = mezial** (spre linia mediană). **+Z = vestibular** (vestibular/labial, spre obraz/buză). Fiecare formă se modelează o singură dată în acest sistem; dinții din stânga vs. dreapta sunt imagini în oglindă și se obțin prin transformarea de plasare (determinant negativ — Three.js inversează automat fețele).

### 6.2 API-ul motorului de geometrie (`src/three/geometry/index.ts`) — singurul punct de import

```ts
export interface ToothShapeInput {
  key: string;                 // cache key, ex. "permanent-upper-first-molar"
  dentition: Dentition; jaw: Jaw; type: ToothType; kind: ToothKind;
  dimensions: ToothDimensions; rootCount: number; cuspCount: number;
}
export function toShapeInput(tooth: Tooth): ToothShapeInput;

export interface MeshData { positions: Float32Array; normals: Float32Array; indices: Uint32Array; }
export interface Box3Like { min: [number, number, number]; max: [number, number, number]; }
export interface ToothLandmarks {
  cejY: number;        // 0
  crownTipY: number;   // cea mai înaltă cuspidă / marginea incizală
  apexY: number;       // apexul celei mai lungi rădăcini (negativ)
  boneCrestY: number;  // creasta osului alveolar (≈ cejY − 1.5)
  bounds: Box3Like;    // bounding box-ul dintelui (fără structurile de susținere)
}

/** Suprafața exterioară a dintelui (smalț + cement) — pentru arcadă. Rulează în worker; cache după key+resolution. */
export function meshToothSurface(input: ToothShapeInput, opts?: { resolution?: number }): Promise<ToothSurfaceResult>;
export interface ToothSurfaceResult extends ToothLandmarks { mesh: MeshData; }

export type SolidLayerKey = 'gingiva' | 'bone' | 'pdl' | 'cementum' | 'enamel' | 'dentin' | 'pulp';
export interface Polyline { points: Float32Array; radius: number; }      // xyz consecutive, mm, spațiu local
export interface CutPlane { normal: [number, number, number]; offset: number; } // se ELIMINĂ regiunea dot(normal,p) > offset

/** Modelul stratificat pentru vizualizatorul de detalii. Câmpurile de bază sunt în cache în worker ⇒ re-secționarea e rapidă. */
export function meshLayeredTooth(input: ToothShapeInput, opts?: {
  resolution?: number; cut?: CutPlane | null; includeSupport?: boolean;
}): Promise<LayeredToothResult>;
export interface LayeredToothResult extends ToothLandmarks {
  solids: Partial<Record<SolidLayerKey, MeshData>>;   // solide ÎNCHISE; cu `cut` au „capace” plane pe secțiune
  nerves: Polyline[]; arteries: Polyline[]; veins: Polyline[];
  anchors: Partial<Record<LayerKey, [number, number, number]>>; // puncte pentru etichete (în/pe fiecare strat)
}

/** Planul de secțiune pentru vizualizator: offset01 ∈ [−1, 1] (store.viewer.cutOffset); 0 = planul cel mai informativ (prin canale). */
export function cutPlaneFor(mode: 'buccolingual' | 'mesiodistal', offset01: number, input: ToothShapeInput): CutPlane;

/** Secțiune 2D clasificată pe pixeli pentru ilustrația ToothSection2D. */
export function sampleSection(input: ToothShapeInput, opts: {
  plane?: 'auto' | 'buccolingual' | 'mesiodistal'; width: number; height: number; includeSupport?: boolean;
}): Promise<SectionSample>;
export interface SectionSample {
  width: number; height: number;
  labels: Uint8Array;           // index în SECTION_CLASSES pentru fiecare pixel (rând cu rând, de sus în jos)
  depth: Float32Array;          // distanța (mm) până la marginea regiunii proprii — pentru umbrire/texturi
  mmPerPx: number;
  plane: 'buccolingual' | 'mesiodistal';
  axisLabels: { left: string; right: string };   // ex. „Vestibular” / „Oral”, „Mezial” / „Distal”
  anchors: Partial<Record<SectionClass, [number, number]>>;  // coordonate pixel pentru etichete
}
export const SECTION_CLASSES: readonly ['background','gingiva','bone','pdl','cementum','enamel','dentin','pulp','artery','vein','nerve'];
export type SectionClass = (typeof SECTION_CLASSES)[number];
```

* Implementare: **SDF (signed distance fields)** compuse (crown + rădăcini cu smooth-union, cuspizi, cingulum, constricție cervicală), poligonizate cu **surface nets** (sau marching cubes) **într-un Web Worker** (`new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' })`), buffere transferabile, normale din gradientul câmpului.
* Straturi: smalț = coaja coroanei (grosime maximă la cuspizi/margine incizală ~2–2,5 mm permanenți, ~1 mm temporari, → 0 la CEJ); cement = coaja rădăcinii (exagerată la ≥ 0,3 mm ca să fie vizibilă); dentină = interiorul minus pulpa; pulpă = camera pulpară (cu coarne pulpare sub cuspizi) + canale radiculare până la foramenul apical; LPD = coajă exterioară a rădăcinii (exagerată ≥ 0,35 mm) sub creasta osoasă; os alveolar = bloc în jurul rădăcinilor minus alveola; gingie = guler moale peste os, marginea liberă ~1 mm deasupra CEJ, cu sulcus.
* Solidele adiacente **nu au suprafețe coincidente** (stratul interior micșorat cu ~0,03 mm) — evită z-fighting în modul translucid.
* Nervii și vasele sunt polilinii (centrul canalului, intră prin foramenul apical, urcă prin canal, se ramifică în camera pulpară spre coarnele pulpare; arteriola și venula însoțesc nervul, ușor decalate/răsucite; sub apex se continuă spre un trunchi în os).
* Dinții temporari: coroane mai bulboase, constricție cervicală pronunțată, smalț subțire, cameră pulpară mare cu coarne proeminente, rădăcini subțiri și (la molari) foarte divergente.

### 6.3 `ArchCanvas` (explorator) — contract în `components/three/ArchCanvas.tsx`

Arcadele pe curbe parabolice (cea superioară puțin mai largă, overjet/overbite ~2 mm, curba Spee discretă), dinți plasați contiguu după `dimensions.mesiodistal`, orientați cu fața vestibulară spre exterior, incisivii ușor înclinați; gingie translucidă (toggle), rădăcinile vizibile prin ea; hover = evidențiere (emisiv mentă + ușoară ridicare) + tooltip; click = `store.selectTooth`; filtrul pe tip estompează ceilalți dinți; `jawOpen` rotește mandibula în jurul unei axe de balama; vederi predefinite animate; etichete cu numere în sistemul activ; animație de intrare (dinții apar dinspre linia mediană); schimbarea dentiției reconstruiește scena animat.

### 6.4 `ToothViewer3D` — contract în `components/three/ToothViewer3D.tsx`

Iluminare de studio (RoomEnvironment/PMREM), materiale per strat cu culorile din palette (smalț ușor translucid/lucios, dentină caldă, pulpă roșiatică, nervi galben emisiv, artere roșii, vene albastre, os mat poros, gingie roz satinat); straturile apar/dispar cu fade; modul **raze X** (țesuturile dure devin sticloase/translucide cu rim-light, interiorul strălucește); **secțiunea** se face cu `meshLayeredTooth({cut})` (capace solide colorate); în timpul tragerii slider-ului se pot folosi temporar clipping planes, apoi re-mesh debounced; tuburile (nervi/vase) se taie cu clipping planes; camera se orientează spre fața secțiunii (vestibulo-orală ⇒ privire dinspre +X, mezio-distală ⇒ dinspre +Z); hover pe strat ⇒ `setActiveLayer` + evidențiere.

### 6.5 `ToothSection2D` — contract în `components/three/ToothSection2D.tsx`

Canvas desenat din `sampleSection`: fiecare clasă cu culoare + textură subtilă (prisme de smalț, tubuli dentinari radiari, trabecule în os, celule în pulpă), contururi fine între regiuni, etichete cu linii de legătură (SVG overlay) spre `anchors`, hover ⇒ numele stratului, click ⇒ `setActiveLayer`, evidențierea stratului activ (restul atenuat).

### 6.6 Performanță

Randare doar când e vizibil (IntersectionObserver + `document.hidden`) și doar când se schimbă ceva / există animații; `setPixelRatio(Math.min(devicePixelRatio, 2))`; geometrii partajate între dinții-oglindă; `dispose()` complet la unmount; generarea geometriilor nu blochează firul principal (worker).

---

## 7. Limbaj vizual

Temă întunecată premium „medical-tech”: fundal bleumarin foarte închis (`--bg`), accente mentă/cyan/violet luminoase, suprafețe glass cu blur, borduri fine translucide, glow-uri subtile, tipografie **Sora** (titluri) + **Inter** (text), titluri mari cu gradient (`.gradient-text`), mult spațiu negativ, animații fine (ease-out, 160–600 ms), reveal la scroll. Toate valorile vin din `styles/tokens.css`; clasele utilitare comune sunt în `styles/base.css` (`.container`, `.section`, `.section-head`, `.eyebrow`, `.title-xl`, `.lead`, `.gradient-text`, `.glass`, `.card`, `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-icon`, `.chip`, `.badge`, `.swatch`, `.segmented`, `.skeleton`, `.reveal`, `.visually-hidden`).

---

## 8. Dezvoltare și verificare

* Backend: `dotnet run --project src/DentalAtlas.Api` → http://localhost:5080 ; teste: `dotnet test`.
* Frontend dev: `cd frontend && npx vite --port <port> --strictPort` (proxy `/api` → `API_TARGET`, implicit `http://localhost:5080`). Pentru mai multe servere simultan: `VITE_CACHE_DIR=node_modules/.vite-<nume>`.
* API simulat: `node scripts/mock-api.mjs` (port 5090) și `API_TARGET=http://localhost:5090`.
* Verificare tipuri: `npx tsc -p tsconfig.app.json` ; teste unitare: `npx vitest run` ; build producție: `npm run build` (scrie în `src/DentalAtlas.Api/wwwroot`).
* Capturi de ecran (WebGL funcțional în headless): `node scripts/shot.mjs --url http://localhost:<port>/ --out <png> --wait 3000 [--eval "window.__dental.store.selectTooth(16)"] [--scroll "#anatomie"] [--full]` — afișează și erorile din consolă. Imaginile PNG se pot inspecta direct.

---

## 9. Referință anatomică (pentru forme și conținut)

* **Incisiv central superior**: coroană lată (MD 8,5 / VO 7 mm), formă de lopată, margine incizală dreaptă, fața vestibulară convexă, cingulum palatinal, creste marginale; rădăcină unică conică ~13 mm. **Lateral superior**: mai mic, unghiul disto-incizal rotunjit.
* **Canin superior**: cea mai lungă rădăcină (~17 mm), cuspidă ascuțită (creasta mezială mai scurtă decât cea distală), creastă vestibulară, cingulum proeminent; „pilonul” arcadei.
* **Primul premolar superior**: 2 cuspizi (vestibular mai înalt), **2 rădăcini** (vestibulară + palatinală); **al doilea premolar superior**: 2 cuspizi aproape egali, 1 rădăcină.
* **Primul molar superior**: coroană romboidală, 4 cuspizi (MV, DV, MP — cel mai mare, DP) + tubercul Carabelli, creastă oblică; **3 rădăcini** (palatinală cea mai lungă și divergentă, MV, DV), trunchi radicular ~4 mm; adesea 4 canale (MV2). Al doilea/al treilea molar: mai mici, rădăcini apropiate/fuzionate.
* **Incisiv central inferior**: cel mai mic dinte (MD 5 mm), simetric, rădăcină îngustă MD dar lată VO. **Canin inferior**: coroană lungă, rădăcină ~16 mm. **Primul premolar inferior**: cuspid vestibular dominant, cuspid lingual mic; **al doilea premolar inferior**: adesea 3 cuspizi.
* **Primul molar inferior**: 5 cuspizi (MV, DV, D, ML, DL), **2 rădăcini** bine separate (mezială curbată distal, distală), de obicei 3 canale. Al doilea molar inferior: 4 cuspizi, șanțuri în cruce.
* **Straturi**: smalț ~96% minerale (hidroxiapatită), cel mai dur țesut din corp, acelular, nu se regenerează; dentină ~70% minerale, tubuli dentinari, sensibilă (teoria hidrodinamică), produsă toată viața de odontoblaste; pulpă — țesut conjunctiv cu odontoblaste, fibroblaste, vase, nervi (plexul Raschkow), funcții formativă/nutritivă/senzitivă/defensivă; nervi — ramuri ale nervului trigemen (V2 maxilar: nervii alveolari superiori; V3 mandibular: nervul alveolar inferior), fibre A-δ (durere ascuțită) și C (durere surdă); vase — ramuri ale arterei maxilare (artere alveolare superioare / alveolară inferioară); cement ~45–50% minerale, fibre Sharpey, acelular cervical / celular apical; LPD 0,15–0,38 mm, amortizor + propriocepție; os alveolar — lamina dura, os spongios, remodelare (ortodonție); gingie — liberă și atașată, sulcus 0,5–3 mm, epiteliu keratinizat.
