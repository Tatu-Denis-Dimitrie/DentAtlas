<div align="center">

<img src="frontend/public/favicon.svg" width="88" height="88" alt="DentAtlas logo" />

# DentAtlas

**An interactive 3D atlas of the human dentition**: every tooth and every layer, from enamel to nerves.

[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-111111?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/license-MIT-2dd4bf)](LICENSE)

<br />

<img src="docs/screenshots/hero.jpg" width="100%" alt="DentAtlas home page: a molar in X-ray mode with the enamel, dentin, pulp and nerves highlighted" />

</div>

<br />

DentAtlas is an educational single-page site that shows the whole human dentition in 3D: the 32 permanent and 20 primary teeth, arranged on the dental arches as in a real mouth. Clicking any tooth opens a detail panel with a sectioned 3D model of it (enamel, dentin, pulp, cementum, periodontal ligament, alveolar bone, gingiva, blood vessels and nerves), a labeled 2D cross-section, and the key facts about it: dimensions, roots and canals, cusps, eruption age, functions, clinical notes and a fun fact.

All 3D models are generated procedurally in the browser from the average anatomical dimensions of each tooth type; no 3D files are downloaded. The content comes from an ASP.NET Core 10 API, which also hosts the web app.

## Features

- **3D explorer**: both arches, translucent gums that show the roots, adjustable mouth opening, animated camera presets (front, occlusal, lateral), filtering by tooth type, number labels in the selected numbering system, and an odontogram as a 2D alternative.
- **Tooth detail panel**: a model with 9 anatomical layers that can be hidden or highlighted, a buccolingual or mesiodistal section with an adjustable position, X-ray mode, auto-rotation and a labeled 2D section. The arrow keys move to the previous or next tooth, and every tooth has its own link (`?tooth=16`).
- **Educational sections**: tooth layers (scrollytelling synced with the illustration), tooth types, the FDI, Universal and Palmer numbering systems with a decoder, animated facts, and a quiz with explanations.
- **Scientific content**: descriptions, innervation, eruption and clinical notes for all 26 tooth kinds, plus 9 anatomical layers and 32 quiz questions.
- **Accessibility and performance**: full keyboard navigation, visible focus and `prefers-reduced-motion` support. The 3D components load on demand, the geometry is computed in Web Workers, and a low-power mode turns on automatically on machines without a GPU.

## Screenshots

| 3D explorer | Occlusal view with FDI numbers |
| :---: | :---: |
| ![3D explorer with both arches](docs/screenshots/explorer.jpg) | ![Occlusal view of the upper arch](docs/screenshots/occlusal.jpg) |
| **Layered model, sectioned** | **X-ray mode** |
| ![Sectioned lower first molar with all layers](docs/screenshots/drawer-3d.jpg) | ![Upper canine in X-ray mode](docs/screenshots/drawer-xray.jpg) |
| **2D cross-section** | **Tooth layers section** |
| ![Labeled 2D cross-section of the upper first molar](docs/screenshots/section-2d.jpg) | ![Tooth layers section of the page](docs/screenshots/anatomy.jpg) |
| **Quiz** | **Mobile** |
| ![Quiz with immediate feedback](docs/screenshots/quiz.jpg) | ![Home page, explorer and detail panel on a phone](docs/screenshots/mobile.jpg) |

## Getting started

Requirements: [.NET SDK 10](https://dotnet.microsoft.com/download) and [Node.js 22+](https://nodejs.org/) with npm.

```bash
git clone https://github.com/Tatu-Denis-Dimitrie/DentAtlas.git
cd DentAtlas
dotnet run --project src/DentalAtlas.Api
```

Then open http://localhost:5080.

The compiled web app (`src/DentalAtlas.Api/wwwroot`) is not committed. On the first build, the C# project runs `npm ci` and `npm run build` in `frontend/` automatically, so the first start takes a little longer. Without Node.js the API still starts, but without the web app. To skip the frontend build, use `dotnet build -p:SkipFrontendBuild=true`.

## Development

For frontend work with hot reload, run the API and the Vite dev server side by side:

```bash
# terminal 1: API
dotnet run --project src/DentalAtlas.Api

# terminal 2: web app (requests to /api are proxied to the API)
cd frontend
npm install
npm run dev
```

| Command | Description |
| --- | --- |
| `dotnet test` | 94 xUnit tests: tooth numbering, content integrity, API |
| `npm test` | 40 Vitest tests for the geometry engine (run in `frontend/`) |
| `npm run typecheck` | TypeScript type check |
| `npm run build` | production build into `src/DentalAtlas.Api/wwwroot` |

## API

| Route | Response |
| --- | --- |
| `GET /api/teeth?dentition=permanent\|primary\|all` | teeth of a dentition (default `permanent`), sorted by FDI number |
| `GET /api/teeth/{fdi}` | a single tooth, for example `/api/teeth/16` |
| `GET /api/layers`, `GET /api/layers/{key}` | the 9 anatomical layers (`enamel`, `pdl`, `nerves`, ...) |
| `GET /api/overview` | statistics, tooth types, facts and numbering systems |
| `GET /api/quiz?count=8&seed=42` | random, unique quiz questions (deterministic with `seed`) |
| `GET /api/health` | service status |
| `GET /openapi/v1.json` | OpenAPI document |

Errors are returned as `application/problem+json`, and any route outside `/api` serves the web app. An excerpt from `GET /api/teeth/16`:

```json
{
  "fdi": 16,
  "universal": "3",
  "palmer": "6┘",
  "jaw": "upper",
  "kind": "first-molar",
  "name": "Upper right first molar",
  "popularName": "Six-year molar",
  "eruption": "6–7 years",
  "dimensions": { "crownHeight": 7.5, "rootLength": 13, "mesiodistal": 10, "buccolingual": 11 },
  "roots": { "count": 3, "names": ["mesiobuccal", "distobuccal", "palatal"], "canals": "3–4" }
}
```

## How the 3D engine works

1. **Parametric shapes.** Each of the 26 tooth shapes (16 permanent per arch and 10 primary) is described in [`anatomy.ts`](frontend/src/three/geometry/anatomy.ts) through proportions: crown profile, cusps, ridges, grooves, cingulum, and curved roots with a root trunk and furcation. Every length is derived from the tooth's average dimensions.
2. **Signed distance fields.** The tooth outline and the pulp space are signed distance fields ([`shapes.ts`](frontend/src/three/geometry/shapes.ts)). The layers are derived from them ([`layers.ts`](frontend/src/three/geometry/layers.ts)): enamel is a shell above the cemento-enamel junction, dentin is the interior minus the pulp, and the bone and gingiva are built around the root.
3. **Watertight meshes.** A "dual marching cubes" variant of surface nets ([`surfaceNets.ts`](frontend/src/three/geometry/surfaceNets.ts)) produces closed meshes with smooth normals. A section is `max(field, plane)`, which gives the flat, colored cut faces.
4. **Nerves and vessels.** The neurovascular bundle enters through the apical foramen, runs up each root canal and branches toward the pulp horns; the artery and vein twist around the nerve ([`nerves.ts`](frontend/src/three/geometry/nerves.ts)).
5. **Off the main thread.** Meshing runs in two Web Workers with zero-copy buffer transfers. The base fields stay cached, so moving the section plane re-meshes in a few hundred milliseconds.

## Project structure

```text
DentAtlas/
├─ src/DentalAtlas.Api/        ASP.NET Core 10: API and web app hosting
│  ├─ Models/                  JSON contract
│  ├─ Data/                    content: teeth, layers, overview, quiz
│  ├─ Services/, Endpoints/    data access and /api routes
│  └─ wwwroot/                 generated by the frontend build
├─ tests/DentalAtlas.Tests/    xUnit tests
├─ frontend/
│  ├─ src/three/geometry/      SDF engine and worker (no React, no DOM)
│  ├─ src/three/               Three.js scenes: arches, viewer, 2D section
│  ├─ src/components/          page sections, detail panel, UI components
│  ├─ dev/                     visual test page for the 3D engine
│  └─ scripts/                 mock API and screenshot tool
└─ docs/                       technical specification and README images
```

## Tech stack

- **Backend**: ASP.NET Core 10 (minimal APIs, ProblemDetails, OpenAPI, Brotli/Gzip compression), xUnit
- **Frontend**: React 19, TypeScript, Vite 8, Three.js, lucide-react, Inter and Sora fonts
- **Testing**: Vitest, xUnit with `WebApplicationFactory`, automated screenshots with Playwright

## Disclaimer

Educational content only; it is not a substitute for professional medical advice. The dimensions are average values from the dental anatomy literature, and the 3D models are procedural reconstructions, not scans of real teeth.

## License

MIT. See [LICENSE](LICENSE).
