/**
 * Anatomical layer fields derived from the two base fields of a tooth model:
 *   t = toothField (outer surface, negative inside) and p = pulpField (pulp space, negative inside),
 * plus analytic supporting structures (alveolar bone block, gingiva).
 *
 * Every function returns a signed field (negative inside the layer). Adjacent solids never share a surface: the inner
 * one is shrunk by EPS so translucent rendering shows no z-fighting.
 */
import type { ToothModel } from './builder';
import { smoothstep, smax } from './math';
import { cejY, cementumThickness, enamelThickness } from './shapes';

/** Gap between adjacent solids (mm). */
export const EPS = 0.03;
/** Periodontal ligament width (exaggerated for visibility, mm). */
export const PDL_WIDTH = 0.38;

/** Geometry of the supporting tissues around one tooth (a sawn block of alveolar process covered by gingiva). */
export interface Support {
  /** Bone block: centre and half extents (x, z), bottom y, rounding radius. */
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  bottomY: number;
  rBone: number;
  /** Gingiva thickness over the bone faces and lowest extent below the crest. */
  gumThick: number;
  gumDepth: number;
  /** Height of the free gingival margin above the CEJ. */
  marginH: number;
  /** Bounds of everything (tooth + support), for grids and fitting. */
  min: [number, number, number];
  max: [number, number, number];
}

const supportCache = new WeakMap<ToothModel, Support>();

export function supportOf(m: ToothModel): Support {
  let s = supportCache.get(m);
  if (s) return s;
  const zLo = m.bmin[2] + 0.6;
  const zHi = m.bmax[2] - 0.6;
  const cz = (zLo + zHi) / 2;
  const hz = (zHi - zLo) / 2 + (m.primary ? 0.9 : 1.15);
  const hx = m.A + (m.primary ? 0.7 : 0.95);
  const apexY = Math.min(...m.apices.map((a) => a[1]), -m.L);
  const bottomY = apexY - (m.primary ? 2.4 : 3.2);
  const gumThick = m.primary ? 1.0 : 1.3;
  const gumDepth = m.primary ? 3.4 : 4.6;
  const marginH = m.primary ? 0.8 : 1.0;
  s = {
    cx: 0,
    cz,
    hx,
    hz,
    bottomY,
    rBone: 1.1,
    gumThick,
    gumDepth,
    marginH,
    min: [Math.min(m.bmin[0], -hx) - 0.4, bottomY - 0.6, Math.min(m.bmin[2], cz - hz - gumThick) - 0.4],
    max: [Math.max(m.bmax[0], hx) + 0.4, m.bmax[1] + 0.2, Math.max(m.bmax[2], cz + hz + gumThick) + 0.4],
  };
  supportCache.set(m, s);
  return s;
}

/** Height of the alveolar crest above (x, z): ~1.5 mm apical to the CEJ, following its scallop. */
export function crestY(m: ToothModel, x: number, z: number): number {
  return m.boneCrestY + 0.85 * cejY(m, x, z);
}

function roundBox(x: number, y: number, z: number, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r: number): number {
  const qx = Math.abs(x - cx) - (hx - r);
  const qy = Math.abs(y - cy) - (hy - r);
  const qz = Math.abs(z - cz) - (hz - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

// ---------------------------------------------------------------------------------------------- tooth layers

// The outer boundaries use the exact field t; the inner boundaries (dentino-enamel and cemento-dentinal junctions) use
// a smoothed copy tb, so the junction does not follow every fissure and ridge of the outer surface.

/** Enamel: crown shell above the CEJ, thickest at the cusp tips / incisal edge, vanishing at the CEJ. */
export function enamelField(m: ToothModel, x: number, y: number, z: number, t: number, tb: number): number {
  const yRel = y - cejY(m, x, z);
  if (yRel < -0.6) return -yRel;
  const te = enamelThickness(m, yRel > 0 ? yRel : 0);
  return Math.max(t, -(tb + te), -yRel);
}

/** Cementum: thin root shell below the CEJ (exaggerated), open at the apical foramen. */
export function cementumField(m: ToothModel, x: number, y: number, z: number, t: number, tb: number, p: number): number {
  const yRel = y - cejY(m, x, z);
  if (yRel > 0.6) return yRel;
  const tc = cementumThickness(m, y);
  return Math.max(t, -(tb + tc), yRel + EPS, -p);
}

/** Thickness of the outer hard shell (enamel above the CEJ, cementum below). */
export function shellThickness(m: ToothModel, x: number, y: number, z: number): number {
  const yRel = y - cejY(m, x, z);
  return yRel >= 0 ? enamelThickness(m, yRel) : cementumThickness(m, y);
}

/** Dentin: everything inside the hard shell, minus the pulp space. */
export function dentinField(m: ToothModel, x: number, y: number, z: number, tb: number, p: number): number {
  return Math.max(tb + shellThickness(m, x, y, z) + EPS, -p);
}

/** Separable box blur of a grid field (`passes` × radius `r` voxels ≈ Gaussian), edges replicated. */
export function blurField(src: Float32Array, nx: number, ny: number, nz: number, r: number, passes: number): Float32Array {
  let a = new Float32Array(src);
  let b = new Float32Array(src.length);
  const line = new Float64Array(Math.max(nx, ny, nz));
  const run = (n: number, stride: number, base: number) => {
    for (let i = 0; i < n; i++) line[i] = a[base + i * stride];
    let s = 0;
    for (let i = -r; i <= r; i++) s += line[Math.min(n - 1, Math.max(0, i))];
    const inv = 1 / (2 * r + 1);
    for (let i = 0; i < n; i++) {
      b[base + i * stride] = s * inv;
      s += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)];
    }
  };
  for (let p = 0; p < passes; p++) {
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) run(nx, 1, nx * (j + ny * k));
    [a, b] = [b, a];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) run(ny, nx, i + nx * ny * k);
    [a, b] = [b, a];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) run(nz, nx * ny, i + nx * j);
    [a, b] = [b, a];
  }
  return a;
}

/** Pulp: chamber + horns + canals, clipped to the tooth (open at the apical foramen). */
export function pulpSolidField(t: number, p: number): number {
  return Math.max(p + EPS, t + 0.05);
}

// ---------------------------------------------------------------------------------------------- support

/** Periodontal ligament: a shell around the root, below the alveolar crest. */
export function pdlField(m: ToothModel, x: number, y: number, z: number, t: number): number {
  return Math.max(EPS - t, t - PDL_WIDTH, y - crestY(m, x, z));
}

/** Alveolar bone: a rounded block around the roots, scalloped crest, minus the socket. */
export function boneField(m: ToothModel, s: Support, x: number, y: number, z: number, t: number): number {
  const top = crestY(m, x, z);
  const cy = (s.bottomY + top + 1.5) / 2;
  const box = roundBox(x, y, z, s.cx, cy, s.cz, s.hx, (top + 1.5 - s.bottomY) / 2, s.hz, s.rBone);
  return Math.max(box, smax(y - top, PDL_WIDTH + EPS - t, 0.25));
}

/** Gingiva: a soft collar over the crest, free margin ~1 mm above the CEJ with a narrow sulcus, covering the bone. */
export function gingivaField(m: ToothModel, s: Support, x: number, y: number, z: number, t: number, bone: number): number {
  const cej = cejY(m, x, z);
  const crest = m.boneCrestY + 0.85 * cej;
  const margin = cej + s.marginH;
  // Outer shape: the bone block grown by the gum thickness, limited below, with a top sloping away from the tooth.
  const yBot = m.boneCrestY - s.gumDepth;
  const yTop = margin + 1.5;
  // Thick collar at the crest, tapering to a thin edge over the bone faces.
  const thick = 0.12 + (s.gumThick - 0.12) * smoothstep(yBot, crest + 0.4, y);
  const box = roundBox(x, y, z, s.cx, (yBot + yTop) / 2, s.cz, s.hx - 0.02, (yTop - yBot) / 2, s.hz + thick, 0.5);
  const top = margin - 0.7 * Math.max(0, t - 0.2);
  let d = smax(box, y - top, 0.6);
  // Sulcus near the margin, attachment lower down.
  const gap = EPS + 0.16 * smoothstep(margin - 1.3, margin - 0.3, y);
  d = Math.max(d, gap - t);
  // Outside the bone and outside the socket (where the PDL lives).
  d = Math.max(d, EPS - bone);
  const socket = Math.max(t - (PDL_WIDTH + 0.06), y - crest);
  d = Math.max(d, EPS - socket);
  return d;
}
