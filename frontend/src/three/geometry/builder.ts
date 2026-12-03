/**
 * ToothModel: the compiled, numeric form of one tooth shape (all lengths in mm, local tooth space), and the
 * ModelBuilder used by `anatomy.ts` to describe each tooth type.
 *
 * The outer surface is made of:
 *  - a LOFTED BODY: superelliptic cross-sections (per-quadrant half-widths, squareness, centre, shear) that vary with
 *    height, sampled into a lookup table. It forms the crown's axial surfaces and, for single-rooted teeth, the root.
 *  - an occlusal / incisal HEIGHT FIELD (cusp cones, ridges, floor, minus fissures and pits) smoothly intersected with
 *    the body: it shapes the chewing surface.
 *  - BLOBS (ellipsoids) and CAPSULES (tapered round cones) smoothly added or subtracted: cingulum, lingual fossa,
 *    labial ridge, Carabelli tubercle, cervical ridges of primary molars, buccal grooves…
 *  - ROOT CHAINS (tapered elliptical tubes along curved axes) smoothly united with a root trunk for multi-rooted teeth.
 * The pulp is built the same way (lofted chamber/canal + horn capsules + canal chains).
 */
import { buildLut, monotoneCubic, type CtrlPoint, type Lut } from './curves';
import { clamp, mix, smoothstep } from './math';
import type { ToothShapeInput } from './types';

/** Profile control point: [u, value, mode]. Mode 's' = fraction of the span cervical→max, 'a' = fraction of max. */
export type PPt = readonly [number, number, ('s' | 'a')?];

export interface CrownSpec {
  /** Mesial / distal half-width profiles over u = y / crownHeight (max = MD / 2). u = 0 is added automatically. */
  xM: PPt[];
  xD: PPt[];
  /** Buccal / lingual extents from the root axis (max = share · BL and (1 − share) · BL). u = 0 is automatic. */
  zB: PPt[];
  zL: PPt[];
  /** Share of the buccolingual dimension on the buccal side of the axis. Default 0.5. */
  buccalShare?: number;
  /** Squareness of the cross-section (0 ellipse … 1 rounded square) over u. */
  sq: CtrlPoint[];
  /** Rhomboid shear of the crown outline (x += shear · z), e.g. upper molars. */
  shear?: number;
  /** Smooth-intersection radius between body and occlusal surface (mesial half / distal half). */
  kTop: number;
  kTopD?: number;
}

/** Normalised occlusal coordinates: x in units of MD/2, z in units of BL/2, h in units of crown height. */
export interface CuspSpec {
  x: number;
  z: number;
  h: number;
  /** Inclination (dimensionless) of the cusp slopes; multiplied per side by sm/sd/sb/sl (default 1). */
  slope: number;
  sm?: number;
  sd?: number;
  sb?: number;
  sl?: number;
  /** Tip rounding radius in mm (default 0.9). */
  rho?: number;
}

export interface RidgeSpec {
  a: readonly [number, number, number];
  b: readonly [number, number, number];
  slope: number;
  rho?: number;
}

export interface GrooveSpec {
  pts: readonly (readonly [number, number])[];
  /** mm */
  depth: number;
  /** half width, mm */
  width: number;
}

export interface PitSpec {
  x: number;
  z: number;
  depth: number;
  width: number;
}

export interface OcclusalSpec {
  cusps: CuspSpec[];
  ridges?: RidgeSpec[];
  grooves?: GrooveSpec[];
  pits?: PitSpec[];
  /** Minimum height of the occlusal surface (fraction of crown height). */
  floor: number;
  /** Smooth-max radius between cusps/ridges (mm). */
  k: number;
}

/** A root chain description (mm, local space). */
export interface RootSpec {
  name: string;
  base: readonly [number, number, number];
  /** Apex (lowest point of the root), before `bend` is applied to the apical part. */
  apex: readonly [number, number, number];
  /** Extra displacement of the apical part (mm, x and z), applied with a t³ profile (apical curvature). */
  bend?: readonly [number, number];
  rx0: number;
  rz0: number;
  rxT: number;
  rzT: number;
  /** Taper exponent (1 = conical, > 1 = stays wide then tapers apically). */
  p?: number;
}

export interface SingleRootSpec {
  /** Half-widths (mm) where the rounded tip begins. */
  tipX: number;
  tipZ: number;
  /** Taper exponent (1 = conical, > 1 = stays wide then tapers). */
  p: number;
  /** Apical displacement (mm, +x mesial, +z buccal). */
  bendX: number;
  bendZ: number;
  sq: number;
  /** Optional proximal (mesial/distal) longitudinal grooves: depth in mm. */
  groove?: number;
}

export interface MultiRootSpec {
  /** Root trunk length below the CEJ (mm). */
  trunk: number;
  roots: RootSpec[];
  /** Smooth-union radius roots ↔ trunk (mm). */
  kRoot: number;
  /** Smooth rounding of the trunk bottom (mm). */
  kBottom: number;
  /** Taper of the trunk cross-section down to the furcation (fraction). */
  trunkTaper?: number;
}

export interface PulpSpec {
  /** Pulp cross-section as a fraction of the outer cross-section: canal (root) and chamber (crown/cervical). */
  canal: number;
  chamber: number;
  /** For single-rooted teeth: flattening of the chamber buccolingually toward its top (0 none … 1 strong). */
  flatten?: number;
  /** Height of the chamber roof / pulp tip (fraction of crown height). */
  roof: number;
  /** Chamber floor (mm, multi-rooted teeth). */
  floor?: number;
  /** Pulp horns: tips in normalised occlusal coordinates (x/(MD/2), z/(BL/2), h = y/crownHeight) + tip radius (mm). */
  horns: { x: number; z: number; h: number; r: number }[];
  /** Minimum canal radius (mm) so the nerve bundle fits. */
  minCanal?: number;
}

export interface EnamelSpec {
  /** Thickness at the CEJ (mm), on the axial walls (middle third) and at the cusp tips / incisal edge. */
  cej: number;
  axial: number;
  top: number;
}

/** Compiled numeric model. Everything in mm. */
export interface ToothModel {
  input: ToothShapeInput;
  H: number;
  L: number;
  A: number;
  a0: number;
  BL: number;
  b0: number;
  primary: boolean;
  /** Outer lofted body: channels xM, xD, zB, zL, sq, cx, cz, shear (value + derivative each). */
  lut: Lut;
  loftY0: number;
  loftY1: number;
  /** Multi-rooted: trunk bottom (furcation) height and its rounding; NaN for single-rooted teeth. */
  bottomY: number;
  kBottom: number;
  topMode: 'occlusal' | 'incisal';
  /** Packed cusps: x, z, y, sm, sd, sb, sl, rho. */
  cusps: Float64Array;
  /** Packed ridges: ax, az, ay, bx, bz, by, slope, rho. */
  ridges: Float64Array;
  /** Packed grooves: ax, az, bx, bz, depth, width. */
  grooves: Float64Array;
  /** Packed pits: x, z, depth, width. */
  pits: Float64Array;
  floorY: number;
  kCusp: number;
  /** Incisal edge height and its end drop (incisal mode). */
  edgeY: number;
  edgeCurve: number;
  kTopM: number;
  kTopD: number;
  /** Lowest height where the top field can matter (culling). */
  topCullY: number;
  /** Packed blobs: op(+1 add / -1 sub), cx, cy, cz, rx, ry, rz, k. */
  blobs: Float64Array;
  /** Packed capsules: op, ax, ay, az, bx, by, bz, ra, rb, k. */
  capsules: Float64Array;
  roots: RootChain[];
  kRoot: number;
  /** Pulp: lofted body channels pxM, pxD, pzB, pzL, psq, pcx, pcz, (shear = 0). */
  pulpLut: Lut;
  pulpY0: number;
  pulpY1: number;
  pulpFloorY: number;
  pulpRoofY: number;
  /** Packed horn capsules (same layout as capsules, op ignored). */
  horns: Float64Array;
  canals: RootChain[];
  /** CEJ wave amplitudes (mm) on the mesial and distal surfaces. */
  cejM: number;
  cejD: number;
  enamel: EnamelSpec;
  /** Alveolar crest height on the facial side. */
  boneCrestY: number;
  /** Conservative bounds of the tooth (for grids). */
  bmin: [number, number, number];
  bmax: [number, number, number];
  /** Nerve skeleton: canal centre lines (apex → chamber), chamber centre, horn tips. */
  canalLines: Float64Array[];
  chamberCenter: [number, number, number];
  hornTips: [number, number, number][];
  /** Root apices (lowest points) in mm. */
  apices: [number, number, number][];
}

/** A tapered elliptical tube along a polyline, evaluated in an anisotropically scaled space (x·s, y, z/s). */
export interface RootChain {
  /** Nodes in scaled space: x, y, z, r (n × 4). */
  nodes: Float64Array;
  n: number;
  s: number;
  /** Unscaled bounding box (without radius margin applied). */
  min: [number, number, number];
  max: [number, number, number];
}

const LUT_STEP = 0.05;

/** Builder used by the anatomy descriptions. Dimensions in mm come from the input. */
export class ModelBuilder {
  readonly input: ToothShapeInput;
  readonly H: number;
  readonly L: number;
  readonly A: number;
  readonly a0: number;
  readonly BL: number;
  readonly b0: number;
  readonly primary: boolean;

  private crownSpec: CrownSpec | null = null;
  private fxM: (u: number) => number = () => 0;
  private fxD: (u: number) => number = () => 0;
  private fzB: (u: number) => number = () => 0;
  private fzL: (u: number) => number = () => 0;
  private fsq: (u: number) => number = () => 0;
  private occ: OcclusalSpec | null = null;
  private incisalEdge: { h: number; curve: number } | null = null;
  private blobs: number[] = [];
  private capsules: number[] = [];
  private single: SingleRootSpec | null = null;
  private multi: MultiRootSpec | null = null;
  private pulpSpec: PulpSpec | null = null;
  cejM = 1;
  cejD = 1;
  enamel: EnamelSpec = { cej: 0.3, axial: 1.3, top: 2.4 };

  constructor(input: ToothShapeInput) {
    this.input = input;
    const d = input.dimensions;
    const pos = (v: number, fb: number) => (Number.isFinite(v) && v > 0 ? v : fb);
    this.H = pos(d.crownHeight, 8);
    this.L = pos(d.rootLength, 13);
    const md = pos(d.mesiodistal, 7);
    const bl = pos(d.buccolingual, 7);
    this.A = md / 2;
    this.a0 = Math.min(pos(d.mesiodistalCervical, md * 0.75) / 2, this.A * 0.98);
    this.BL = bl;
    this.b0 = Math.min(pos(d.buccolingualCervical, bl * 0.85) / 2, bl * 0.49);
    this.primary = input.dentition === 'primary';
  }

  // ---------------------------------------------------------------- crown profiles
  crown(spec: CrownSpec): void {
    this.crownSpec = spec;
    const share = spec.buccalShare ?? 0.5;
    const zBmax = Math.max(this.b0 * 1.001, share * this.BL);
    const zLmax = Math.max(this.b0 * 1.001, (1 - share) * this.BL);
    const mk = (pts: PPt[], c: number, max: number) => {
      const cp: CtrlPoint[] = [[0, c]];
      for (const [u, v, mode] of pts) cp.push([u, mode === 'a' ? v * max : c + v * (max - c)]);
      return monotoneCubic(cp);
    };
    this.fxM = mk(spec.xM, this.a0, this.A);
    this.fxD = mk(spec.xD, this.a0, this.A);
    this.fzB = mk(spec.zB, this.b0, zBmax);
    this.fzL = mk(spec.zL, this.b0, zLmax);
    this.fsq = monotoneCubic(spec.sq);
  }

  /** Crown profile queries (mm) at u = y / H, available after crown(). */
  xM(u: number): number {
    return this.fxM(u);
  }
  xD(u: number): number {
    return this.fxD(u);
  }
  zB(u: number): number {
    return this.fzB(u);
  }
  zL(u: number): number {
    return this.fzL(u);
  }
  /** Buccolingual centre of the crown at height u (mm). */
  zMid(u: number): number {
    return (this.fzB(u) - this.fzL(u)) / 2;
  }

  /** Converts normalised occlusal coordinates (x/(MD/2), z/(BL/2), h) to mm. */
  occ3(x: number, z: number, h: number): [number, number, number] {
    return [x * this.A, h * this.H, z * this.BL * 0.5];
  }

  occlusal(spec: OcclusalSpec): void {
    this.occ = spec;
  }

  /** Incisal edge (incisors): flat top at h (fraction of H) with the ends dropping by `curve` mm. */
  incisal(h: number, curve = 0): void {
    this.incisalEdge = { h, curve };
  }

  /** Ellipsoid feature (mm). op: 'add' smooth union, 'sub' smooth subtraction. */
  blob(op: 'add' | 'sub', c: readonly number[], r: readonly number[], k: number): void {
    this.blobs.push(op === 'add' ? 1 : -1, c[0], c[1], c[2], r[0], r[1], r[2], k);
  }

  /** Tapered capsule feature (mm). */
  capsule(op: 'add' | 'sub', a: readonly number[], b: readonly number[], ra: number, rb: number, k: number): void {
    this.capsules.push(op === 'add' ? 1 : -1, a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, k);
  }

  singleRoot(spec: SingleRootSpec): void {
    this.single = spec;
    this.multi = null;
  }

  multiRoot(spec: MultiRootSpec): void {
    this.multi = spec;
    this.single = null;
  }

  pulp(spec: PulpSpec): void {
    this.pulpSpec = spec;
  }

  /** Normalised -> mm for a root spec helper: x in units of a0 (cervical MD/2), z in units of b0. */
  rootPt(xn: number, y: number, zn: number): [number, number, number] {
    return [xn * this.a0, y, zn * this.b0];
  }

  // ---------------------------------------------------------------- compile
  build(): ToothModel {
    const cs = this.crownSpec;
    if (!cs) throw new Error('crown() not called');
    const H = this.H;
    const L = this.L;
    const a0 = this.a0;
    const b0 = this.b0;
    const multi = this.multi;
    const single = this.single ?? (multi ? null : defaultSingle(this));

    // ---- outer lofted body
    const topY = H * 1.32;
    let loftY0: number;
    let bottomY = NaN;
    let rootX: (y: number) => number;
    let rootZB: (y: number) => number;
    let rootZL: (y: number) => number;
    let rootCx: (y: number) => number = () => 0;
    let rootCz: (y: number) => number = () => 0;
    let rootSq: number;
    let apexY: number;
    if (single) {
      const tipLen = Math.max(single.tipX, single.tipZ) * 1.05;
      const vs = Math.max(0.5, 1 - tipLen / L);
      const prof = (r0: number, rt: number) => (y: number) => {
        const v = clamp(-y / L, 0, 1);
        if (v <= vs) return r0 + (rt - r0) * Math.pow(v / vs, single.p);
        const w = (v - vs) / (1 - vs);
        return rt * Math.sqrt(Math.max(0, 1 - w * w));
      };
      rootX = prof(a0, single.tipX);
      rootZB = prof(b0, single.tipZ);
      rootZL = rootZB;
      const bend = (y: number) => {
        const v = clamp(-y / L, 0, 1);
        return Math.pow(smoothstep(0.3, 1, v), 1.4);
      };
      rootCx = (y) => single.bendX * bend(y);
      rootCz = (y) => single.bendZ * bend(y);
      rootSq = single.sq;
      loftY0 = -L;
      apexY = -L;
    } else {
      const m = multi!;
      const taper = m.trunkTaper ?? 0.1;
      bottomY = -m.trunk;
      const tp = (r0: number) => (y: number) => r0 * (1 - taper * clamp(-y / Math.max(1, m.trunk), 0, 1.6));
      rootX = tp(a0);
      rootZB = tp(b0);
      rootZL = rootZB;
      rootSq = cs.sq[0]?.[1] ?? 0.3;
      loftY0 = bottomY - 2.5;
      apexY = Math.min(...m.roots.map((r) => r.apex[1]));
    }
    const loftY1 = topY;
    const blendBand = 0.6; // crown/root profile blending around the CEJ (mm)
    const blendW = (y: number) => smoothstep(-blendBand, blendBand * 0.5, y);
    const u = (y: number) => Math.max(0, y) / H;
    const shear = cs.shear ?? 0;
    const fx = (crownF: (u: number) => number, rootF: (y: number) => number) => (y: number) =>
      mix(rootF(y), crownF(u(y)), blendW(y));
    const lut = smoothLut(
      buildLut(
        [
          fx(this.fxM, rootX),
          fx(this.fxD, rootX),
          fx(this.fzB, rootZB),
          fx(this.fzL, rootZL),
          (y) => mix(rootSq, this.fsq(u(y)), blendW(y)),
          (y) => (y < 0 ? rootCx(y) : 0),
          (y) => (y < 0 ? rootCz(y) : 0),
          (y) => shear * smoothstep(-1, 1.5, y),
        ],
        loftY0,
        loftY1,
        Math.ceil((loftY1 - loftY0) / LUT_STEP) + 1,
      ),
      single ? -L + Math.max(single.tipX, single.tipZ) * 1.6 : -Infinity,
    );

    // ---- top surface
    const cusps: number[] = [];
    const ridges: number[] = [];
    const grooves: number[] = [];
    const pits: number[] = [];
    let floorY = H * 0.6;
    let kCusp = 0.8;
    let topMode: 'occlusal' | 'incisal' = 'occlusal';
    let edgeY = H;
    let edgeCurve = 0;
    const zs = this.BL * 0.5;
    if (this.occ) {
      const o = this.occ;
      for (const c of o.cusps) {
        const s = c.slope;
        cusps.push(
          c.x * this.A,
          c.z * zs,
          c.h * H,
          s * (c.sm ?? 1),
          s * (c.sd ?? 1),
          s * (c.sb ?? 1),
          s * (c.sl ?? 1),
          c.rho ?? 0.9,
        );
      }
      for (const r of o.ridges ?? []) {
        ridges.push(r.a[0] * this.A, r.a[1] * zs, r.a[2] * H, r.b[0] * this.A, r.b[1] * zs, r.b[2] * H, r.slope, r.rho ?? 0.5);
      }
      for (const g of o.grooves ?? []) {
        for (let i = 0; i + 1 < g.pts.length; i++) {
          grooves.push(g.pts[i][0] * this.A, g.pts[i][1] * zs, g.pts[i + 1][0] * this.A, g.pts[i + 1][1] * zs, g.depth, g.width);
        }
      }
      for (const p of o.pits ?? []) pits.push(p.x * this.A, p.z * zs, p.depth, p.width);
      floorY = o.floor * H;
      kCusp = o.k;
    } else {
      topMode = 'incisal';
      edgeY = (this.incisalEdge?.h ?? 1) * H;
      edgeCurve = this.incisalEdge?.curve ?? 0;
    }
    let topMin = topMode === 'incisal' ? edgeY - edgeCurve - 1.5 : floorY - 1.5;
    for (let i = 0; i < pits.length; i += 4) topMin = Math.min(topMin, floorY - pits[i + 2] - 1.5);
    const topCullY = topMin - Math.max(cs.kTop, cs.kTopD ?? cs.kTop) - 2.5;

    // ---- roots
    const roots: RootChain[] = [];
    const apices: [number, number, number][] = [];
    if (multi) {
      for (const r of multi.roots) {
        const chain = makeChain(r, 1);
        roots.push(chain);
        const bend = r.bend ?? [0, 0];
        apices.push([r.apex[0] + bend[0], r.apex[1], r.apex[2] + bend[1]]);
      }
    } else if (single) {
      apices.push([single.bendX, -L, single.bendZ]);
    }

    // ---- pulp
    const ps = this.pulpSpec ?? defaultPulp(this);
    const minCanal = ps.minCanal ?? (this.primary ? 0.32 : 0.36);
    const roofY = ps.roof * H;
    const pulpFloorY = multi ? (ps.floor ?? Math.max(-multi.trunk + 1.4, -2.2)) : -Infinity;
    const pulpY0 = multi ? pulpFloorY - 1.5 : -L - 0.6;
    const pulpY1 = roofY + 1.5;
    const flatten = ps.flatten ?? 0;
    const outerAt = (ch: number, y: number) => {
      // outer profile value at y (unsmoothed definitions)
      const w = blendW(y);
      const uu = u(y);
      switch (ch) {
        case 0:
          return mix(rootX(y), this.fxM(uu), w);
        case 1:
          return mix(rootX(y), this.fxD(uu), w);
        case 2:
          return mix(rootZB(y), this.fzB(uu), w);
        default:
          return mix(rootZL(y), this.fzL(uu), w);
      }
    };
    // Fraction of the outer section occupied by the pulp: canal in the root, chamber around the CEJ, tapering to
    // the roof (buccolingually flattened for anterior teeth).
    const frac = (y: number, bl: boolean) => {
      const chamberMid = multi ? (pulpFloorY + roofY) / 2 : roofY * 0.35;
      const tRoot = smoothstep(-Math.min(L * 0.45, 5), chamberMid, y);
      let f = mix(ps.canal, ps.chamber, tRoot);
      if (bl && flatten > 0) f *= 1 - flatten * smoothstep(chamberMid, roofY, y);
      return f;
    };
    const pChan = (ch: number) => (y: number) => {
      const yy = Math.min(y, roofY);
      const base = outerAt(ch, yy);
      const f = frac(yy, ch >= 2);
      return Math.max(minCanal * (ch >= 2 ? 1.05 : 1), base * f);
    };
    const pulpLut = smoothLut(
      buildLut(
        [
          pChan(0),
          pChan(1),
          pChan(2),
          pChan(3),
          () => 0.15,
          (y) => (y < 0 ? rootCx(y) : 0),
          (y) => (y < 0 ? rootCz(y) : (this.zMid(u(y)) * 0.85) * smoothstep(0, roofY, y)),
          () => 0,
        ],
        pulpY0,
        pulpY1,
        Math.ceil((pulpY1 - pulpY0) / LUT_STEP) + 1,
      ),
      -Infinity,
    );
    const horns: number[] = [];
    const hornTips: [number, number, number][] = [];
    const chamberCenter: [number, number, number] = [0, multi ? (pulpFloorY + roofY) / 2 : roofY * 0.4, 0];
    if (!multi) chamberCenter[2] = this.zMid(u(chamberCenter[1])) * 0.85 * smoothstep(0, roofY, chamberCenter[1]);
    for (const hs of ps.horns) {
      const tip: [number, number, number] = [hs.x * this.A, hs.h * H, hs.z * zs];
      hornTips.push(tip);
      const by = Math.min(roofY - 0.7, tip[1] - 0.8);
      const base = [tip[0] * 0.55 + chamberCenter[0] * 0.45, by, tip[2] * 0.55 + chamberCenter[2] * 0.45];
      horns.push(1, base[0], base[1], base[2], tip[0], tip[1], tip[2], Math.max(hs.r * 2.2, 0.9), hs.r, 0.5);
    }
    const canals: RootChain[] = [];
    const canalLines: Float64Array[] = [];
    if (multi) {
      for (const r of multi.roots) {
        const fc = ps.canal;
        const bend = r.bend ?? [0, 0];
        const spec: RootSpec = {
          ...r,
          base: [r.base[0], pulpFloorY + 0.4, r.base[2]],
          rx0: Math.max(minCanal * 1.3, r.rx0 * fc * 1.35),
          rz0: Math.max(minCanal * 1.3, r.rz0 * fc * 1.35),
          rxT: Math.max(minCanal * 0.9, r.rxT * fc),
          rzT: Math.max(minCanal * 0.9, r.rzT * fc),
          apex: [r.apex[0], r.apex[1] - 0.6, r.apex[2]],
          bend,
        };
        canals.push(makeChain(spec, 1));
        canalLines.push(chainCenterline(r, pulpFloorY + 0.2, 24));
      }
    } else {
      // Canal centre line follows the lofted root axis.
      const n = 28;
      const line = new Float64Array(n * 3);
      const yTop = Math.min(chamberCenter[1], roofY - 0.5);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const y = mix(-L + 0.05, yTop, t);
        line[i * 3] = y < 0 ? rootCx(y) : 0;
        line[i * 3 + 1] = y;
        line[i * 3 + 2] = y < 0 ? rootCz(y) : this.zMid(u(y)) * 0.85 * smoothstep(0, roofY, y);
      }
      canalLines.push(line);
    }

    // ---- bounds
    let bx0 = Infinity;
    let bx1 = -Infinity;
    let bz0 = Infinity;
    let bz1 = -Infinity;
    for (let y = loftY0; y <= H; y += 0.25) {
      const yy = Math.max(y, single ? -L : bottomY);
      const cx = yy < 0 ? rootCx(yy) : 0;
      const cz = yy < 0 ? rootCz(yy) : 0;
      const w = blendW(yy);
      const sh = Math.abs(shear) * Math.max(this.fzB(u(yy)), this.fzL(u(yy))) * smoothstep(-1, 1.5, yy);
      bx1 = Math.max(bx1, cx + mix(rootX(yy), this.fxM(u(yy)), w) + sh);
      bx0 = Math.min(bx0, cx - mix(rootX(yy), this.fxD(u(yy)), w) - sh);
      bz1 = Math.max(bz1, cz + mix(rootZB(yy), this.fzB(u(yy)), w));
      bz0 = Math.min(bz0, cz - mix(rootZL(yy), this.fzL(u(yy)), w));
    }
    for (const rc of roots) {
      bx0 = Math.min(bx0, rc.min[0]);
      bx1 = Math.max(bx1, rc.max[0]);
      bz0 = Math.min(bz0, rc.min[2]);
      bz1 = Math.max(bz1, rc.max[2]);
    }
    const blobArr = new Float64Array(this.blobs);
    for (let i = 0; i < blobArr.length; i += 8) {
      if (blobArr[i] < 0) continue;
      bx0 = Math.min(bx0, blobArr[i + 1] - blobArr[i + 4]);
      bx1 = Math.max(bx1, blobArr[i + 1] + blobArr[i + 4]);
      bz0 = Math.min(bz0, blobArr[i + 3] - blobArr[i + 6]);
      bz1 = Math.max(bz1, blobArr[i + 3] + blobArr[i + 6]);
    }
    const capArr = new Float64Array(this.capsules);
    for (let i = 0; i < capArr.length; i += 10) {
      if (capArr[i] < 0) continue;
      const r = Math.max(capArr[i + 7], capArr[i + 8]);
      bx0 = Math.min(bx0, capArr[i + 1] - r, capArr[i + 4] - r);
      bx1 = Math.max(bx1, capArr[i + 1] + r, capArr[i + 4] + r);
      bz0 = Math.min(bz0, capArr[i + 3] - r, capArr[i + 6] - r);
      bz1 = Math.max(bz1, capArr[i + 3] + r, capArr[i + 6] + r);
    }
    let maxTop = topMode === 'incisal' ? edgeY : 0;
    for (let i = 0; i < cusps.length; i += 8) maxTop = Math.max(maxTop, cusps[i + 2]);
    for (let i = 0; i < ridges.length; i += 8) maxTop = Math.max(maxTop, ridges[i + 2], ridges[i + 5]);
    const margin = 0.6;
    const bmin: [number, number, number] = [bx0 - margin, Math.min(apexY, loftY0 + 2) - margin, bz0 - margin];
    const bmax: [number, number, number] = [bx1 + margin, Math.min(maxTop, topY) + margin, bz1 + margin];

    return {
      input: this.input,
      H,
      L,
      A: this.A,
      a0,
      BL: this.BL,
      b0,
      primary: this.primary,
      lut,
      loftY0: single ? -L : loftY0,
      loftY1,
      bottomY,
      kBottom: multi?.kBottom ?? 1,
      topMode,
      cusps: new Float64Array(cusps),
      ridges: new Float64Array(ridges),
      grooves: new Float64Array(grooves),
      pits: new Float64Array(pits),
      floorY,
      kCusp,
      edgeY,
      edgeCurve,
      kTopM: cs.kTop,
      kTopD: cs.kTopD ?? cs.kTop,
      topCullY,
      blobs: blobArr,
      capsules: capArr,
      roots,
      kRoot: multi?.kRoot ?? 1,
      pulpLut,
      pulpY0,
      pulpY1,
      pulpFloorY,
      pulpRoofY: roofY,
      horns: new Float64Array(horns),
      canals,
      cejM: this.cejM,
      cejD: this.cejD,
      enamel: this.enamel,
      boneCrestY: this.primary ? -1.2 : -1.5,
      bmin,
      bmax,
      canalLines,
      chamberCenter,
      hornTips,
      apices,
    };
  }
}

function defaultSingle(b: ModelBuilder): SingleRootSpec {
  return { tipX: 0.6, tipZ: 0.7, p: 1.2, bendX: -0.3, bendZ: 0, sq: 0.2 + 0 * b.H };
}

function defaultPulp(b: ModelBuilder): PulpSpec {
  return { canal: 0.25, chamber: 0.42, roof: b.primary ? 0.55 : 0.45, horns: [] };
}

/** Gaussian smoothing of every LUT channel (removes the crown/root profile kink); derivatives recomputed. */
function smoothLut(lut: Lut, protectBelow: number): Lut {
  const { n, channels, data, t0, inv } = lut;
  const sigma = 0.3 * inv; // 0.3 mm in samples
  const rad = Math.ceil(sigma * 2.5);
  const w: number[] = [];
  let ws = 0;
  for (let i = -rad; i <= rad; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    w.push(v);
    ws += v;
  }
  for (let i = 0; i < w.length; i++) w[i] /= ws;
  const vals = new Float64Array(n);
  const out = new Float64Array(n);
  for (let c = 0; c < channels; c++) {
    for (let i = 0; i < n; i++) vals[i] = data[(i * channels + c) * 2];
    for (let i = 0; i < n; i++) {
      const t = t0 + i / inv;
      if (t < protectBelow) {
        out[i] = vals[i];
        continue;
      }
      let s = 0;
      for (let k = -rad; k <= rad; k++) {
        const j = Math.min(n - 1, Math.max(0, i + k));
        s += vals[j] * w[k + rad];
      }
      out[i] = s;
    }
    for (let i = 0; i < n; i++) {
      data[(i * channels + c) * 2] = out[i];
      const a = Math.max(0, i - 1);
      const b = Math.min(n - 1, i + 1);
      data[(i * channels + c) * 2 + 1] = ((out[b] - out[a]) * inv) / (b - a);
    }
  }
  return lut;
}

/** Builds a root (or canal) chain from a spec: 9 nodes along a t³-bent axis, linear-ish taper, rounded apex. */
export function makeChain(r: RootSpec, radiusScale: number): RootChain {
  const n = 9;
  const bend = r.bend ?? [0, 0];
  const p = r.p ?? 1.2;
  const s = Math.sqrt(Math.max(0.3, Math.min(3.5, r.rz0 / r.rx0)));
  const nodes = new Float64Array(n * 4);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const rT = Math.sqrt(r.rxT * r.rzT) * radiusScale;
  // The apex is the lowest point: the last node sits one tip radius above it.
  const ax = r.apex[0];
  const ay = r.apex[1] + rT;
  const az = r.apex[2];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const bx = mix(r.base[0], ax, t) + bend[0] * t * t * t;
    const by = mix(r.base[1], ay, t);
    const bz = mix(r.base[2], az, t) + bend[1] * t * t * t;
    const rx = mix(r.rx0, r.rxT, Math.pow(t, p)) * radiusScale;
    const rz = mix(r.rz0, r.rzT, Math.pow(t, p)) * radiusScale;
    const rr = Math.sqrt(rx * rz);
    nodes[i * 4] = bx * s;
    nodes[i * 4 + 1] = by;
    nodes[i * 4 + 2] = bz / s;
    nodes[i * 4 + 3] = rr;
    const ex = rr / s; // unscaled half-extent in x is rr / s
    const ez = rr * s;
    min[0] = Math.min(min[0], bx - ex);
    max[0] = Math.max(max[0], bx + ex);
    min[1] = Math.min(min[1], by - rr);
    max[1] = Math.max(max[1], by + rr);
    min[2] = Math.min(min[2], bz - ez);
    max[2] = Math.max(max[2], bz + ez);
  }
  return { nodes, n, s, min, max };
}

/** Centre line of a root chain from `yTop` (chamber floor) down to just past the apex, n points (xyz). */
function chainCenterline(r: RootSpec, yTop: number, n: number): Float64Array {
  const bend = r.bend ?? [0, 0];
  const out = new Float64Array(n * 3);
  // Points ordered apex -> chamber (nerves enter through the apical foramen).
  for (let i = 0; i < n; i++) {
    const t = 1 - i / (n - 1);
    const bx = mix(r.base[0], r.apex[0], t) + bend[0] * t * t * t;
    const by = mix(Math.max(r.base[1], yTop), r.apex[1] + 0.05, t);
    const bz = mix(r.base[2], r.apex[2], t) + bend[1] * t * t * t;
    out[i * 3] = bx;
    out[i * 3 + 1] = by;
    out[i * 3 + 2] = bz;
  }
  // Extend the top to the chamber floor along the vertical.
  out[(n - 1) * 3 + 1] = Math.max(out[(n - 1) * 3 + 1], yTop);
  return out;
}
