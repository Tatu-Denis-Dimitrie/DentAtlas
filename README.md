<div align="center">

<img src="frontend/public/favicon.svg" width="88" height="88" alt="Sigla DentAtlas" />

# DentAtlas

**Atlasul interactiv 3D al danturii umane** — fiecare dinte, fiecare strat, de la smalț până la nervi.

[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-111111?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Licență MIT](https://img.shields.io/badge/licen%C8%9B%C4%83-MIT-2dd4bf)](LICENSE)

<br />

<img src="docs/images/hero.jpg" width="100%" alt="Pagina principală DentAtlas: un molar în modul raze X, cu smalțul, dentina, pulpa și nervii evidențiați" />

</div>

<br />

DentAtlas este un landing page educațional care arată **toată dantura umană în 3D**: cei 32 de dinți permanenți și cei 20 de dinți temporari, așezați pe arcade exact ca în gură. Un click pe orice dinte deschide un panou cu **modelul lui în secțiune** — smalț, dentină, pulpă, cement, ligament parodontal, os alveolar, gingie, vase de sânge și nervi — o **ilustrație anatomică 2D** etichetată și tot ce merită știut despre el: dimensiuni, rădăcini și canale, cuspizi, vârsta erupției, funcții, note clinice și curiozități.

Toate modelele 3D sunt **generate procedural în browser**, din dimensiunile anatomice medii ale fiecărui tip de dinte, fără fișiere 3D descărcate. Conținutul, scris în română, vine dintr-un API **ASP.NET Core 10**, care servește și aplicația.

## ✨ Funcționalități

- 🦷 **Exploratorul 3D** — ambele arcade, gingie translucidă prin care se văd rădăcinile, deschiderea gurii, vederi animate (frontal, ocluzal, lateral), filtru pe tipuri de dinți, etichete în sistemul de numerotare ales și o odontogramă ca alternativă 2D.
- 🔬 **Panoul de detalii** — model cu 9 straturi care pot fi ascunse sau evidențiate, secțiune vestibulo-orală sau mezio-distală cu poziție reglabilă, mod raze X, auto-rotire și secțiunea 2D cu etichete. Navighezi între dinți cu <kbd>←</kbd> / <kbd>→</kbd>, iar fiecare dinte are propriul link (`?dinte=16`).
- 📚 **Secțiuni educaționale** — straturile dintelui (scrollytelling sincronizat cu ilustrația), tipurile de dinți, sistemele de numerotare FDI, Universal și Palmer (cu decodor), curiozități animate și un quiz cu explicații.
- 🇷🇴 **Conținut științific în română** — descrieri, inervație, erupție și note clinice pentru toate cele 26 de tipuri de dinți, plus 9 straturi anatomice și 32 de întrebări de quiz.
- ⚡ **Accesibil și rapid** — navigare completă din tastatură, focus vizibil, respectă `prefers-reduced-motion`; componentele 3D se încarcă doar la nevoie, geometria se calculează în Web Workers, iar pe calculatoarele fără placă video se activează automat un mod economic.

## 🖼️ Capturi de ecran

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/explorer.jpg" alt="Exploratorul 3D cu ambele arcade și fișa dintelui de sub cursor" />
      <p align="center"><b>Exploratorul 3D</b><br /><sub>arcadele, gingia translucidă și fișa dintelui de sub cursor</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/occlusal.jpg" alt="Vedere ocluzală a arcadei superioare cu numerele FDI" />
      <p align="center"><b>Vedere ocluzală</b><br /><sub>arcada superioară, cu numerotarea FDI</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/drawer-3d.jpg" alt="Primul molar inferior drept secționat, cu toate straturile" />
      <p align="center"><b>Modelul stratificat</b><br /><sub>secțiune prin rădăcina mezială a primului molar</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/drawer-xray.jpg" alt="Caninul superior în modul raze X" />
      <p align="center"><b>Modul raze X</b><br /><sub>caninul superior, cu cea mai lungă rădăcină din gură</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/section-2d.jpg" alt="Secțiune anatomică 2D etichetată prin primul molar superior" />
      <p align="center"><b>Secțiunea anatomică 2D</b><br /><sub>generată din același model, cu texturi și etichete</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/anatomy.jpg" alt="Secțiunea despre straturile dintelui" />
      <p align="center"><b>Straturile unui dinte</b><br /><sub>ilustrația urmărește fișa citită</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/quiz.jpg" alt="Quiz cu feedback imediat și explicație" />
      <p align="center"><b>Quiz</b><br /><sub>feedback imediat, explicații și link spre dinte</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/mobile.jpg" alt="DentAtlas pe telefon: pagina principală, exploratorul și panoul de detalii" />
      <p align="center"><b>Pe telefon</b><br /><sub>panoul de detalii devine ecran complet</sub></p>
    </td>
  </tr>
</table>

## 🚀 Pornire rapidă

Ai nevoie de [.NET SDK 10](https://dotnet.microsoft.com/download) și de [Node.js 22+](https://nodejs.org/) (cu npm).

```bash
git clone https://github.com/Tatu-Denis-Dimitrie/DentAtlas.git
cd DentAtlas
dotnet run --project src/DentalAtlas.Api
```

Apoi deschide **http://localhost:5080**.

> [!NOTE]
> Interfața compilată (`src/DentalAtlas.Api/wwwroot`) nu e inclusă în repository. La prima compilare, proiectul C# rulează automat `npm ci` și `npm run build` în `frontend/`, așa că primul start durează puțin mai mult. Dacă Node.js lipsește, API-ul pornește oricum, dar fără interfață; build-ul frontend-ului poate fi sărit cu `dotnet build -p:SkipFrontendBuild=true`.

## 🛠️ Dezvoltare

Pentru lucrul la interfață cu reîncărcare instantanee, pornește API-ul și serverul Vite în paralel:

```bash
# terminalul 1 — API-ul
dotnet run --project src/DentalAtlas.Api

# terminalul 2 — interfața (cererile /api ajung la API prin proxy)
cd frontend
npm install
npm run dev
```

| Comandă | Ce face |
| --- | --- |
| `dotnet test` | 94 de teste xUnit: numerotarea dentară, integritatea conținutului, API-ul |
| `npm test` | 40 de teste Vitest pentru motorul de geometrie (din `frontend/`) |
| `npm run typecheck` | verificarea tipurilor TypeScript |
| `npm run build` | build de producție în `src/DentalAtlas.Api/wwwroot` |

## 🔌 API

| Rută | Răspuns |
| --- | --- |
| `GET /api/teeth?dentition=permanent\|primary\|all` | lista dinților (implicit `permanent`), sortată după numărul FDI |
| `GET /api/teeth/{fdi}` | un dinte, de exemplu `/api/teeth/16` |
| `GET /api/layers` · `GET /api/layers/{key}` | cele 9 straturi anatomice (`enamel`, `pdl`, `nerves`…) |
| `GET /api/overview` | statistici, tipuri de dinți, curiozități, sisteme de numerotare |
| `GET /api/quiz?count=8&seed=42` | întrebări unice, alese aleator (deterministe cu `seed`) |
| `GET /api/health` | starea serviciului |
| `GET /openapi/v1.json` | documentul OpenAPI |

Erorile se întorc ca `application/problem+json`, iar orice altă rută din afara `/api` servește aplicația. Un extras din `GET /api/teeth/16`:

```json
{
  "fdi": 16,
  "universal": "3",
  "palmer": "6┘",
  "jaw": "upper",
  "kind": "first-molar",
  "name": "Primul molar superior drept",
  "popularName": "Molarul de 6 ani",
  "eruption": "6–7 ani",
  "dimensions": { "crownHeight": 7.5, "rootLength": 13, "mesiodistal": 10, "buccolingual": 11 },
  "roots": { "count": 3, "names": ["mezio-vestibulară", "disto-vestibulară", "palatinală"], "canals": "3–4" }
}
```

## 🧠 Cum funcționează motorul 3D

```mermaid
flowchart LR
  A["Dinte din API<br/>dimensiuni medii"] --> B["anatomy.ts<br/>26 de forme"]
  B --> C["Câmpuri de distanță<br/>contur și pulpă"]
  C --> D["Straturi<br/>smalț, dentină, cement,<br/>ligament, os, gingie"]
  C --> E["Nervi și vase<br/>polilinii"]
  C --> G["Secțiune 2D<br/>clasificare pe pixel"]
  D --> F["Surface nets<br/>mesh etanș"]
  F --> H["Three.js<br/>arcade și vizualizator"]
  E --> H
```

1. **Forme parametrice.** Fiecare dintre cele 26 de forme (16 permanente pe arcadă și 10 temporare) e descrisă în [`anatomy.ts`](frontend/src/three/geometry/anatomy.ts) prin proporții: profilul coroanei, cuspizi, creste, fisuri, cingulum, rădăcini curbate cu trunchi și furcație. Toate lungimile vin din dimensiunile medii ale dintelui.
2. **Câmpuri de distanță (SDF).** Conturul dintelui și spațiul pulpar sunt câmpuri de distanță cu semn ([`shapes.ts`](frontend/src/three/geometry/shapes.ts)). Straturile se obțin din ele ([`layers.ts`](frontend/src/three/geometry/layers.ts)): smalțul e o coajă deasupra joncțiunii smalț–cement, dentina e interiorul minus pulpa, iar osul și gingia sunt construite în jurul rădăcinii.
3. **Suprafețe închise.** O variantă de surface nets de tip „dual marching cubes” ([`surfaceNets.ts`](frontend/src/three/geometry/surfaceNets.ts)) produce mesh-uri etanșe, cu normale netede. Secțiunea este `max(câmp, plan)`, de unde fețele plane și colorate ale tăieturii.
4. **Nervi și vase.** Mănunchiul neurovascular intră prin foramenul apical, urcă prin fiecare canal și se ramifică spre coarnele pulpare; artera și vena se răsucesc în jurul nervului ([`nerves.ts`](frontend/src/three/geometry/nerves.ts)).
5. **Fără blocaje.** Calculele rulează în doi Web Workers, cu buffere transferate fără copiere. Câmpurile de bază rămân în cache, așa că o nouă poziție a secțiunii se recalculează în câteva sute de milisecunde.

## 🗂️ Structura proiectului

```text
DentAtlas/
├─ src/DentalAtlas.Api/        ASP.NET Core 10: API-ul și servirea aplicației
│  ├─ Models/                  contractul JSON
│  ├─ Data/                    conținutul: dinți, straturi, prezentare, quiz
│  ├─ Services/, Endpoints/    accesul la date și rutele /api
│  └─ wwwroot/                 generat de build-ul frontend-ului
├─ tests/DentalAtlas.Tests/    teste xUnit
├─ frontend/
│  ├─ src/three/geometry/      motorul SDF și worker-ul (fără React și fără DOM)
│  ├─ src/three/               scenele Three.js: arcade, vizualizator, secțiune 2D
│  ├─ src/components/          secțiunile paginii, panoul de detalii, componente UI
│  ├─ dev/                     pagina de test vizual a motorului 3D
│  └─ scripts/                 API-ul simulat și capturile de ecran
└─ docs/                       specificația tehnică și imaginile din acest README
```

## 🧰 Tehnologii

| | |
| --- | --- |
| **Backend** | ASP.NET Core 10 (minimal APIs, ProblemDetails, OpenAPI, compresie Brotli/Gzip), xUnit |
| **Frontend** | React 19, TypeScript, Vite 8, Three.js, lucide-react, fonturile Inter și Sora |
| **Calitate** | Vitest, xUnit cu `WebApplicationFactory`, capturi de ecran automate cu Playwright |

## ⚠️ Notă

Conținut educațional — nu înlocuiește consultul medical de specialitate. Dimensiunile sunt valori medii din literatura de anatomie dentară, iar modelele 3D sunt reconstrucții procedurale, nu scanări ale unor dinți reali.

## 📄 Licență

Distribuit sub licența MIT. Detaliile sunt în [LICENSE](LICENSE).
