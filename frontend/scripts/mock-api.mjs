#!/usr/bin/env node
/**
 * Mock of the ASP.NET Core API for frontend-only development (docs/SPEC.md §8).
 * Same JSON contract as the real backend (src/types.ts), with plausible but SHORT placeholder texts.
 *
 *   node scripts/mock-api.mjs            # listens on http://localhost:5090 (MOCK_PORT to override)
 *   API_TARGET=http://localhost:5090 npx vite --port 5175
 */
import http from 'node:http';

const PORT = Number(process.env.MOCK_PORT ?? 5090);

const PERMANENT = [
  { position: 1, kind: 'central-incisor', type: 'incisor', short: 'Incisiv central', up: [10.5, 13, 8.5, 7, 7, 6], lo: [9, 12.5, 5, 3.5, 6, 5.3], roots: [1, 1], cusps: [0, 0] },
  { position: 2, kind: 'lateral-incisor', type: 'incisor', short: 'Incisiv lateral', up: [9, 13, 6.5, 5, 6, 5], lo: [9.5, 14, 5.5, 4, 6.5, 5.8], roots: [1, 1], cusps: [0, 0] },
  { position: 3, kind: 'canine', type: 'canine', short: 'Canin', up: [10, 17, 7.5, 5.5, 8, 7], lo: [11, 16, 7, 5.5, 7.5, 7], roots: [1, 1], cusps: [1, 1] },
  { position: 4, kind: 'first-premolar', type: 'premolar', short: 'Primul premolar', up: [8.5, 14, 7, 5, 9, 8], lo: [8.5, 14, 7, 5, 7.5, 6.5], roots: [2, 1], cusps: [2, 2] },
  { position: 5, kind: 'second-premolar', type: 'premolar', short: 'Al doilea premolar', up: [8.5, 14, 7, 5, 9, 8], lo: [8, 14.5, 7, 5, 8, 7], roots: [1, 1], cusps: [2, 3] },
  { position: 6, kind: 'first-molar', type: 'molar', short: 'Primul molar', up: [7.5, 13, 10, 8, 11, 10], lo: [7.5, 14, 11, 9, 10.5, 9], roots: [3, 2], cusps: [4, 5] },
  { position: 7, kind: 'second-molar', type: 'molar', short: 'Al doilea molar', up: [7, 12, 9, 7, 11, 10], lo: [7, 13, 10.5, 8, 10, 9], roots: [3, 2], cusps: [4, 4] },
  { position: 8, kind: 'third-molar', type: 'molar', short: 'Al treilea molar', up: [6.5, 11, 8.5, 6.5, 10, 9.5], lo: [7, 11, 10, 7.5, 9.5, 9], roots: [3, 2], cusps: [3, 5] },
];

const PRIMARY = [
  { position: 1, kind: 'central-incisor', type: 'incisor', short: 'Incisiv central temporar', up: [6, 10, 6.5, 4.5, 5, 4], lo: [5, 9, 4.2, 3, 4, 3.5], roots: [1, 1], cusps: [0, 0] },
  { position: 2, kind: 'lateral-incisor', type: 'incisor', short: 'Incisiv lateral temporar', up: [5.6, 11.4, 5.1, 3.7, 4, 3.7], lo: [5.2, 10, 4.1, 3, 4, 3.5], roots: [1, 1], cusps: [0, 0] },
  { position: 3, kind: 'canine', type: 'canine', short: 'Canin temporar', up: [6.5, 13.5, 7, 5.1, 7, 5.5], lo: [6, 11.5, 5, 3.7, 4.8, 4], roots: [1, 1], cusps: [1, 1] },
  { position: 4, kind: 'first-molar', type: 'molar', short: 'Primul molar temporar', up: [5.1, 10, 7.3, 5.2, 8.5, 6.9], lo: [6, 9.8, 7.7, 6.5, 7, 5.3], roots: [3, 2], cusps: [3, 4] },
  { position: 5, kind: 'second-molar', type: 'molar', short: 'Al doilea molar temporar', up: [5.7, 11.7, 8.2, 6.4, 10, 8.3], lo: [5.5, 11.3, 9.9, 7.2, 8.7, 6.4], roots: [3, 2], cusps: [4, 5] },
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRST';

function universal(quadrant, position) {
  switch (quadrant) {
    case 1: return String(9 - position);
    case 2: return String(8 + position);
    case 3: return String(25 - position);
    case 4: return String(24 + position);
    case 5: return LETTERS[5 - position];
    case 6: return LETTERS[4 + position];
    case 7: return LETTERS[15 - position];
    case 8: return LETTERS[14 + position];
  }
}

function palmer(quadrant, position, primary) {
  const n = primary ? 'ABCDE'[position - 1] : String(position);
  switch ((quadrant - 1) % 4) {
    case 0: return `${n}┘`;
    case 1: return `└${n}`;
    case 2: return `┌${n}`;
    case 3: return `${n}┐`;
  }
}

function makeTooth(dentition, quadrant, k) {
  const upper = quadrant % 4 === 1 || quadrant % 4 === 2;
  const right = quadrant % 4 === 1 || quadrant % 4 === 0;
  const d = upper ? k.up : k.lo;
  const jawWord = upper ? 'superior' : 'inferior';
  const sideWord = right ? 'drept' : 'stâng';
  const primary = dentition === 'primary';
  const rootCount = upper ? k.roots[0] : k.roots[1];
  const cuspCount = upper ? k.cusps[0] : k.cusps[1];
  const fdi = quadrant * 10 + k.position;
  return {
    fdi,
    universal: universal(quadrant, k.position),
    palmer: palmer(quadrant, k.position, primary),
    dentition,
    jaw: upper ? 'upper' : 'lower',
    side: right ? 'right' : 'left',
    quadrant,
    position: k.position,
    type: k.type,
    kind: k.kind,
    name: `${k.short} ${jawWord} ${sideWord}`,
    shortName: k.short,
    popularName: k.kind === 'third-molar' ? 'Măseaua de minte' : null,
    description: `[MOCK] ${k.short} ${jawWord}. Text descriptiv provizoriu pentru dezvoltarea interfeței.`,
    functions: k.type === 'molar' ? ['Măcinarea alimentelor', 'Susținerea ocluziei'] : k.type === 'incisor' ? ['Tăierea alimentelor', 'Fonație', 'Estetică'] : ['Sfâșierea alimentelor', 'Ghidaj canin'],
    eruption: primary ? '8–12 luni' : '7–8 ani',
    rootCompletion: primary ? '1,5–2 ani' : '10 ani',
    exfoliation: primary ? '6–7 ani' : null,
    dimensions: {
      crownHeight: d[0], rootLength: d[1], totalLength: +(d[0] + d[1]).toFixed(1),
      mesiodistal: d[2], mesiodistalCervical: d[3], buccolingual: d[4], buccolingualCervical: d[5],
    },
    roots: {
      count: rootCount,
      names: rootCount === 3 ? ['mezio-vestibulară', 'disto-vestibulară', 'palatinală'] : rootCount === 2 ? (upper ? ['vestibulară', 'palatinală'] : ['mezială', 'distală']) : ['unică'],
      canals: rootCount === 3 ? '3–4' : rootCount === 2 ? '2–3' : '1',
      typicalCanals: rootCount === 3 ? 4 : rootCount === 2 ? 3 : 1,
      description: '[MOCK] Descrierea rădăcinilor.',
    },
    cusps: { count: cuspCount, names: Array.from({ length: cuspCount }, (_, i) => `cuspida ${i + 1}`), description: '[MOCK] Descrierea cuspizilor.' },
    layerNotes: [
      { layer: 'enamel', thickness: primary ? '≈ 1 mm' : 'până la 2,5 mm', note: '[MOCK] Smalțul acestui dinte.' },
      { layer: 'pulp', thickness: null, note: '[MOCK] Camera pulpară.' },
    ],
    clinicalNotes: ['[MOCK] Notă clinică 1.', '[MOCK] Notă clinică 2.'],
    funFact: '[MOCK] Curiozitate despre acest dinte.',
  };
}

const TEETH = [];
for (const q of [1, 2, 3, 4]) for (const k of PERMANENT) TEETH.push(makeTooth('permanent', q, k));
for (const q of [5, 6, 7, 8]) for (const k of PRIMARY) TEETH.push(makeTooth('primary', q, k));
TEETH.sort((a, b) => a.fdi - b.fdi);

const LAYERS = [
  ['gingiva', 'Gingie', 'Gingiva', 'support', '#e7848f'],
  ['bone', 'Os alveolar', 'Processus alveolaris', 'support', '#d8c8ad'],
  ['pdl', 'Ligament parodontal', 'Ligamentum periodontale', 'support', '#f4a7b9'],
  ['cementum', 'Cement', 'Cementum', 'hard', '#cfae72'],
  ['enamel', 'Smalț', 'Enamelum', 'hard', '#f4f0e6'],
  ['dentin', 'Dentină', 'Dentinum', 'hard', '#e9c98b'],
  ['pulp', 'Pulpă dentară', 'Pulpa dentis', 'soft', '#ef6f7f'],
  ['vessels', 'Vase de sânge', 'Vasa sanguinea', 'soft', '#e5484d'],
  ['nerves', 'Nervi', 'Nervi dentales', 'soft', '#ffd54a'],
].map(([key, name, scientificName, category, color], i) => ({
  key, name, scientificName, category, color, order: i + 1,
  shortDescription: `[MOCK] ${name} — descriere scurtă.`,
  description: `[MOCK] ${name}: descriere detaliată provizorie, două-trei propoziții despre rolul acestui strat în anatomia dintelui.`,
  composition: '[MOCK] Compoziție.',
  thickness: '[MOCK] Grosime.',
  functions: ['[MOCK] Funcție 1', '[MOCK] Funcție 2'],
  facts: ['[MOCK] Fapt interesant.'],
}));

const OVERVIEW = {
  title: 'DentAtlas',
  tagline: '[MOCK] Atlas dentar interactiv',
  stats: [
    { value: '32', label: 'dinți permanenți', detail: '[MOCK]' },
    { value: '20', label: 'dinți temporari', detail: '[MOCK]' },
    { value: '9', label: 'straturi anatomice', detail: '[MOCK]' },
    { value: '96%', label: 'minerale în smalț', detail: '[MOCK]' },
  ],
  toothTypes: [
    ['incisor', 'Incisiv', 'Incisivi', 8, 8], ['canine', 'Canin', 'Canini', 4, 4], ['premolar', 'Premolar', 'Premolari', 8, 0], ['molar', 'Molar', 'Molari', 12, 8],
  ].map(([type, name, pluralName, permanentCount, primaryCount]) => ({
    type, name, pluralName, permanentCount, primaryCount, function: '[MOCK] Funcția principală.', description: '[MOCK] Descriere.', shape: '[MOCK] Formă.',
  })),
  facts: Array.from({ length: 6 }, (_, i) => ({ title: `[MOCK] Curiozitate ${i + 1}`, text: '[MOCK] Text scurt al curiozității.', icon: ['shield', 'zap', 'activity', 'sparkles', 'clock', 'heart'][i] })),
  numberingSystems: [
    { key: 'fdi', name: 'FDI (ISO 3950)', description: '[MOCK] Două cifre: cadran + poziție.', example: '16' },
    { key: 'universal', name: 'Universal (ADA)', description: '[MOCK] Numere 1–32.', example: '3' },
    { key: 'palmer', name: 'Palmer (Zsigmondy)', description: '[MOCK] Simbol de cadran + număr.', example: '6┘' },
  ],
};

const QUIZ = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  question: `[MOCK] Întrebarea ${i + 1}: care este cel mai dur țesut din corpul uman?`,
  options: ['Smalțul', 'Dentina', 'Cementul', 'Osul'],
  correctIndex: 0,
  explanation: '[MOCK] Smalțul conține ~96% minerale.',
  category: 'Straturi',
  relatedFdi: null,
  relatedLayer: 'enamel',
}));

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
    const p = url.pathname.replace(/\/+$/, '');
    if (req.method !== 'GET') return send(res, 405, { title: 'Method not allowed' });
    if (p === '/api/health') return send(res, 200, { status: 'ok', version: 'mock' });
    if (p === '/api/teeth') {
      const d = url.searchParams.get('dentition') ?? 'permanent';
      if (!['permanent', 'primary', 'all'].includes(d)) return send(res, 400, { title: 'Invalid dentition' });
      return send(res, 200, d === 'all' ? TEETH : TEETH.filter((t) => t.dentition === d));
    }
    const m = p.match(/^\/api\/teeth\/(\d+)$/);
    if (m) {
      const t = TEETH.find((x) => x.fdi === Number(m[1]));
      return t ? send(res, 200, t) : send(res, 404, { title: 'Not found', status: 404 });
    }
    if (p === '/api/layers') return send(res, 200, LAYERS);
    const lm = p.match(/^\/api\/layers\/([a-z]+)$/);
    if (lm) {
      const l = LAYERS.find((x) => x.key === lm[1]);
      return l ? send(res, 200, l) : send(res, 404, { title: 'Not found', status: 404 });
    }
    if (p === '/api/overview') return send(res, 200, OVERVIEW);
    if (p === '/api/quiz') {
      const count = Math.max(1, Math.min(QUIZ.length, Number(url.searchParams.get('count') ?? 8) || 8));
      const shuffled = [...QUIZ].sort(() => Math.random() - 0.5).slice(0, count);
      return send(res, 200, shuffled);
    }
    return send(res, 404, { title: 'Not found', status: 404 });
  })
  .listen(PORT, () => console.log(`[mock-api] http://localhost:${PORT}/api`));
