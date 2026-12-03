/**
 * Layered tooth model for the detail viewer: closed solids per anatomical layer, optionally cut by a plane
 * (flat caps on the section), plus nerves/vessels and label anchors.
 *
 * The two base fields (outer surface t and pulp p) are sampled once per (shape, resolution, support) and kept in an
 * LRU cache, so a new cut only re-derives the layer fields and re-meshes them.
 */
import type { ToothModel } from './builder';
import { gridSize, makeGrid, regionOf, sampleField, type Grid, type Region } from './grid';
import {
  blurField,
  boneField,
  cementumField,
  dentinField,
  enamelField,
  gingivaField,
  pdlField,
  pulpSolidField,
  supportOf,
  type Support,
} from './layers';
import { getModel } from './model';
import { buildNeuroVascular, type NeuroVascular } from './nerves';
import { pulpField, toothField } from './shapes';
import { extractSurface } from './surfaceNets';
import type { CutPlane, LayeredToothResult, MeshData, SolidLayerKey, ToothShapeInput } from './types';
import type { LayerKey } from '../../types';

interface BaseFields {
  id: string;
  m: ToothModel;
  s: Support;
  g: Grid;
  t: Float32Array;
  /** Smoothed copy of t, for the inner junctions (DEJ, CDJ). */
  tb: Float32Array;
  p: Float32Array;
  support: boolean;
  nv: NeuroVascular;
  regions: Record<SolidLayerKey, Region>;
  /** Tooth bounds from the sampled field (landmarks). */
  crownTipY: number;
  apexY: number;
}

const LRU: BaseFields[] = [];
const LRU_SIZE = 3;

function baseFields(input: ToothShapeInput, h: number, support: boolean): BaseFields {
  const id = `${input.key}|${h}|${support ? 1 : 0}`;
  const hit = LRU.findIndex((b) => b.id === id);
  if (hit >= 0) {
    const b = LRU[hit];
    LRU.splice(hit, 1);
    LRU.unshift(b);
    return b;
  }
  const m = getModel(input);
  const s = supportOf(m);
  const g = makeGrid(support ? s.min : m.bmin, support ? s.max : m.bmax, h, 2);
  const n = gridSize(g);
  const t = new Float32Array(n);
  sampleField(g, (x, y, z) => toothField(m, x, y, z), t, 3.2, support ? 3.4 : 0.8);
  const tb = blurField(t, g.nx, g.ny, g.nz, 2, 2);
  const p = new Float32Array(n).fill(5);
  const apexY = Math.min(...m.apices.map((a) => a[1]), -m.L);
  const hornTop = Math.max(m.pulpRoofY, ...m.hornTips.map((ht) => ht[1]));
  const pulpRegion = regionOf(g, [m.bmin[0], apexY - 1.2, m.bmin[2]], [m.bmax[0], hornTop + 1.2, m.bmax[2]], 2);
  sampleField(g, (x, y, z) => pulpField(m, x, y, z), p, 1.2, 1.2, { region: pulpRegion });

  const cejTop = Math.max(m.cejM, m.cejD);
  const crestTop = m.boneCrestY + 0.85 * cejTop;
  const bb = { min: m.bmin, max: m.bmax };
  const full: Region = [0, g.nx - 1, 0, g.ny - 1, 0, g.nz - 1];
  const regions: Record<SolidLayerKey, Region> = {
    enamel: regionOf(g, [bb.min[0], -0.8, bb.min[2]], bb.max, 2),
    cementum: regionOf(g, [bb.min[0], apexY - 1, bb.min[2]], [bb.max[0], cejTop + 0.8, bb.max[2]], 2),
    dentin: regionOf(g, bb.min, bb.max, 2),
    pulp: pulpRegion,
    pdl: regionOf(g, [bb.min[0] - 0.6, apexY - 1.2, bb.min[2] - 0.6], [bb.max[0] + 0.6, crestTop + 0.6, bb.max[2] + 0.6], 2),
    bone: full,
    gingiva: regionOf(g, [s.min[0], m.boneCrestY - s.gumDepth - 1, s.min[2]], [s.max[0], cejTop + s.marginH + 2.2, s.max[2]], 2),
  };

  const b: BaseFields = {
    id,
    m,
    s,
    g,
    t,
    tb,
    p,
    support,
    nv: buildNeuroVascular(m),
    regions,
    crownTipY: m.bmax[1] - 0.6,
    apexY,
  };
  LRU.unshift(b);
  if (LRU.length > LRU_SIZE) LRU.pop();
  return b;
}

type SolidFn = (m: ToothModel, s: Support, x: number, y: number, z: number, t: number, tb: number, p: number) => number;

const SOLIDS: Record<SolidLayerKey, SolidFn> = {
  enamel: (m, _s, x, y, z, t, tb) => enamelField(m, x, y, z, t, tb),
  cementum: (m, _s, x, y, z, t, tb, p) => cementumField(m, x, y, z, t, tb, p),
  dentin: (m, _s, x, y, z, _t, tb, p) => dentinField(m, x, y, z, tb, p),
  pulp: (_m, _s, _x, _y, _z, t, _tb, p) => pulpSolidField(t, p),
  pdl: (m, _s, x, y, z, t) => pdlField(m, x, y, z, t),
  bone: (m, s, x, y, z, t) => boneField(m, s, x, y, z, t),
  gingiva: (m, s, x, y, z, t) => gingivaField(m, s, x, y, z, t, boneField(m, s, x, y, z, t)),
};

const TOOTH_SOLIDS: SolidLayerKey[] = ['enamel', 'cementum', 'dentin', 'pulp'];
const SUPPORT_SOLIDS: SolidLayerKey[] = ['pdl', 'bone', 'gingiva'];

let scratch = new Float32Array(0);

export interface LayeredOptions {
  resolution?: number;
  cut?: CutPlane | null;
  includeSupport?: boolean;
}

export function computeLayered(input: ToothShapeInput, opts: LayeredOptions = {}): LayeredToothResult {
  const h = Math.max(0.12, opts.resolution ?? 0.22);
  const support = opts.includeSupport ?? true;
  const base = baseFields(input, h, support);
  const { m, s, g, t, tb, p } = base;
  const n = gridSize(g);
  if (scratch.length < n) scratch = new Float32Array(n);
  const cut = opts.cut ?? null;
  const nx = cut?.normal[0] ?? 0;
  const ny = cut?.normal[1] ?? 0;
  const nz = cut?.normal[2] ?? 0;
  const off = cut?.offset ?? 0;

  const solids: Partial<Record<SolidLayerKey, MeshData>> = {};
  const anchors: Partial<Record<LayerKey, [number, number, number]>> = {};
  const keys = support ? [...SUPPORT_SOLIDS, ...TOOTH_SOLIDS] : TOOTH_SOLIDS;

  for (const key of keys) {
    const fn = SOLIDS[key];
    const [i0, i1, j0, j1, k0, k1] = base.regions[key];
    let best = Infinity;
    let bi = -1;
    for (let k = k0; k <= k1; k++) {
      const z = g.z0 + k * g.h;
      for (let j = j0; j <= j1; j++) {
        const y = g.y0 + j * g.h;
        let idx = i0 + g.nx * (j + g.ny * k);
        for (let i = i0; i <= i1; i++, idx++) {
          const x = g.x0 + i * g.h;
          let v = fn(m, s, x, y, z, t[idx], tb[idx], p[idx]);
          if (cut) {
            const pd = nx * x + ny * y + nz * z - off;
            // Anchor: the deepest point of the layer just behind the cut face.
            if (pd <= 0 && pd > -1.6 * g.h && v < best) {
              best = v;
              bi = idx;
            }
            if (pd > v) v = pd;
          } else if (v < best) {
            best = v;
            bi = idx;
          }
          scratch[idx] = v;
        }
      }
    }
    const mesh = extractSurface(g, scratch, { region: base.regions[key] });
    if (mesh.indices.length > 0) solids[key] = mesh;
    if (bi >= 0 && best < 0) {
      const i = bi % g.nx;
      const j = Math.floor(bi / g.nx) % g.ny;
      const k = Math.floor(bi / (g.nx * g.ny));
      anchors[key] = [g.x0 + i * g.h, g.y0 + j * g.h, g.z0 + k * g.h];
    }
  }

  // Nerve / vessel anchors: a point of the first canal bundle, on the kept side of the cut.
  const pick = (lines: { points: Float32Array }[]): [number, number, number] | undefined => {
    let bestP: [number, number, number] | undefined;
    let bestScore = Infinity;
    for (const l of lines.slice(1)) {
      const pts = l.points;
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i];
        const y = pts[i + 1];
        const z = pts[i + 2];
        const pd = cut ? nx * x + ny * y + nz * z - off : -1;
        if (pd > 0) continue;
        // Prefer mid-root height, close to the cut face.
        const score = Math.abs(y - (m.boneCrestY - m.L * 0.35)) + (cut ? Math.abs(pd) * 2 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestP = [x, y, z];
        }
      }
    }
    return bestP;
  };
  const nervePt = pick(base.nv.nerves);
  const vesselPt = pick(base.nv.arteries);
  if (nervePt) anchors.nerves = nervePt;
  if (vesselPt) anchors.vessels = vesselPt;

  return {
    cejY: 0,
    crownTipY: base.crownTipY,
    apexY: base.apexY,
    boneCrestY: m.boneCrestY,
    bounds: { min: [m.bmin[0] + 0.6, m.bmin[1] + 0.6, m.bmin[2] + 0.6], max: [m.bmax[0] - 0.6, m.bmax[1] - 0.6, m.bmax[2] - 0.6] },
    solids,
    nerves: base.nv.nerves,
    arteries: base.nv.arteries,
    veins: base.nv.veins,
    anchors,
  };
}

