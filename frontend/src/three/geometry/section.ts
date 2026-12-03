/**
 * 2D anatomical section: every pixel of a plane through the tooth is classified into SECTION_CLASSES.
 *
 * Image conventions: crown at the TOP for every tooth; buccolingual sections show buccal (+Z) on the LEFT,
 * mesiodistal sections show mesial (+X) on the LEFT. The base fields are sampled on a coarse lattice (~0.08 mm) and
 * interpolated per pixel; the classification itself is exact per pixel.
 */
import {
  PDL_WIDTH,
  blurField,
  boneField,
  crestY,
  gingivaField,
  supportOf,
} from './layers';
import { getModel } from './model';
import { buildNeuroVascular } from './nerves';
import { autoPlane, informativeX, informativeZ } from './planes';
import { cejY, cementumThickness, enamelThickness, pulpField, toothField } from './shapes';
import { SECTION_CLASSES, type Polyline, type SectionClass, type SectionSample, type ToothShapeInput } from './types';

export interface SectionOptions {
  plane?: 'auto' | 'buccolingual' | 'mesiodistal';
  width: number;
  height: number;
  includeSupport?: boolean;
}

const C = Object.fromEntries(SECTION_CLASSES.map((c, i) => [c, i])) as Record<SectionClass, number>;

export function computeSection(input: ToothShapeInput, opts: SectionOptions): SectionSample {
  const m = getModel(input);
  const support = opts.includeSupport ?? true;
  const W = Math.max(16, Math.round(opts.width));
  const Hh = Math.max(16, Math.round(opts.height));
  const auto = autoPlane(m);
  const plane = opts.plane && opts.plane !== 'auto' ? opts.plane : auto.plane;
  const offset = plane === auto.plane ? auto.offset : plane === 'buccolingual' ? informativeX(m) : informativeZ(m);
  const bl = plane === 'buccolingual';
  const s = supportOf(m);

  // Content box in plane coordinates (horizontal axis a = z for BL, x for MD; vertical = y).
  const lo = support ? s.min : m.bmin;
  const hi = support ? s.max : m.bmax;
  const aMin = bl ? lo[2] : lo[0];
  const aMax = bl ? hi[2] : hi[0];
  const yMin = lo[1];
  const yMax = hi[1];
  const margin = 0.06;
  const mmPerPx = Math.max((aMax - aMin) / (W * (1 - 2 * margin)), (yMax - yMin) / (Hh * (1 - 2 * margin)));
  const aMid = (aMin + aMax) / 2;
  const yMid = (yMin + yMax) / 2;
  // Pixel (px, py) -> plane coords: a decreases to the right (buccal / mesial on the left), y decreases downwards.
  const aAt = (px: number) => aMid - (px + 0.5 - W / 2) * mmPerPx;
  const yAt = (py: number) => yMid - (py + 0.5 - Hh / 2) * mmPerPx;
  const to3 = (a: number, y: number): [number, number, number] => (bl ? [offset, y, a] : [a, y, offset]);

  // ---- coarse lattice of the base fields
  const step = Math.max(mmPerPx, 0.075);
  const la0 = aMin - 2 * step;
  const ly0 = yMin - 2 * step;
  const lw = Math.ceil((aMax - aMin) / step) + 5;
  const lh = Math.ceil((yMax - yMin) / step) + 5;
  const T = new Float32Array(lw * lh);
  const P = new Float32Array(lw * lh);
  const tb0 = bl ? m.bmin[2] : m.bmin[0];
  const tb1 = bl ? m.bmax[2] : m.bmax[0];
  for (let j = 0; j < lh; j++) {
    const y = ly0 + j * step;
    for (let i = 0; i < lw; i++) {
      const a = la0 + i * step;
      const [x, yy, z] = to3(a, y);
      // Far from the tooth a box distance is enough (all thresholds are < 3.5 mm).
      const far = Math.max(tb0 - a, a - tb1, m.bmin[1] - y, y - m.bmax[1]);
      const tv = far > 3.6 ? far : toothField(m, x, yy, z);
      T[i + j * lw] = tv;
      P[i + j * lw] = tv < 0.3 ? pulpField(m, x, yy, z) : 5;
    }
  }
  const TB = blurField(T, lw, lh, 1, Math.max(1, Math.round(0.42 / step)), 2);
  const lerp = (F: Float32Array, a: number, y: number) => {
    const fi = (a - la0) / step;
    const fj = (y - ly0) / step;
    const i = Math.max(0, Math.min(lw - 2, Math.floor(fi)));
    const j = Math.max(0, Math.min(lh - 2, Math.floor(fj)));
    const u = Math.max(0, Math.min(1, fi - i));
    const v = Math.max(0, Math.min(1, fj - j));
    const o = i + j * lw;
    return (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + lw] * (1 - u) + F[o + lw + 1] * u) * v;
  };

  // ---- neurovascular bundles near the plane (projected onto it)
  const nv = buildNeuroVascular(m);
  const nearPlane = (l: Polyline) => {
    let mn = Infinity;
    for (let i = 0; i < l.points.length; i += 3) mn = Math.min(mn, Math.abs((bl ? l.points[i] : l.points[i + 2]) - offset));
    return mn < 1.3;
  };
  const flatten = (ls: Polyline[], k2d: number) =>
    ls.filter(nearPlane).map((l) => {
      const pts = new Float32Array(l.points);
      for (let i = 0; i < pts.length; i += 3) pts[i + (bl ? 0 : 2)] = offset; // project onto the plane
      return { points: pts, r2: (l.radius * k2d + 0.03) ** 2 };
    });
  const nerves = flatten(nv.nerves, 1.05);
  const arteries = flatten(nv.arteries, 1.3);
  const veins = flatten(nv.veins, 1.3);

  // ---- classify every pixel
  const labels = new Uint8Array(W * Hh);
  for (let py = 0; py < Hh; py++) {
    const y = yAt(py);
    for (let px = 0; px < W; px++) {
      const a = aAt(px);
      const [x, , z] = to3(a, y);
      const t = lerp(T, a, y);
      let cls: number = C.background;
      if (t < 0) {
        const p = lerp(P, a, y);
        if (p < 0) cls = C.pulp;
        else {
          const yRel = y - cejY(m, x, z);
          const tb = lerp(TB, a, y);
          if (yRel >= 0 && tb > -enamelThickness(m, yRel)) cls = C.enamel;
          else if (yRel < 0 && tb > -cementumThickness(m, y)) cls = C.cementum;
          else cls = C.dentin;
        }
      } else if (support) {
        if (t < PDL_WIDTH && y < crestY(m, x, z)) cls = C.pdl;
        else {
          const bone = boneField(m, s, x, y, z, t);
          if (bone < 0) cls = C.bone;
          else if (gingivaField(m, s, x, y, z, t, bone) < 0) cls = C.gingiva;
        }
      }
      labels[px + py * W] = cls;
    }
  }

  // ---- paint the projected bundles (veins, then arteries, then nerves on top) over pulp / PDL / bone
  const canHost = (c: number) => c === C.pulp || c === C.bone || c === C.pdl || c === C.vein || c === C.artery || c === C.nerve;
  const paint = (ls: { points: Float32Array; r2: number }[], cls: number) => {
    for (const l of ls) {
      const rpx = Math.sqrt(l.r2) / mmPerPx;
      const pts = l.points;
      const ppx = (i: number) => (aMid - (bl ? pts[i + 2] : pts[i])) / mmPerPx + W / 2 - 0.5;
      const ppy = (i: number) => (yMid - pts[i + 1]) / mmPerPx + Hh / 2 - 0.5;
      for (let i = 0; i + 5 < pts.length; i += 3) {
        const ax = ppx(i);
        const ay = ppy(i);
        const bx = ppx(i + 3);
        const by = ppy(i + 3);
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - rpx));
        const x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + rpx));
        const y0 = Math.max(0, Math.floor(Math.min(ay, by) - rpx));
        const y1 = Math.min(Hh - 1, Math.ceil(Math.max(ay, by) + rpx));
        const ux = bx - ax;
        const uy = by - ay;
        const l2 = ux * ux + uy * uy;
        for (let yy = y0; yy <= y1; yy++) {
          for (let xx = x0; xx <= x1; xx++) {
            let tt = l2 > 0 ? ((xx - ax) * ux + (yy - ay) * uy) / l2 : 0;
            tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
            const dx = xx - ax - ux * tt;
            const dy = yy - ay - uy * tt;
            if (dx * dx + dy * dy > rpx * rpx) continue;
            const o = xx + yy * W;
            if (canHost(labels[o])) labels[o] = cls;
          }
        }
      }
    }
  };
  paint(veins, C.vein);
  paint(nerves, C.nerve);
  paint(arteries, C.artery);

  // ---- depth: chamfer distance (px) to the nearest pixel of another class, then mm
  const depth = chamfer(labels, W, Hh);
  for (let i = 0; i < depth.length; i++) depth[i] *= mmPerPx;

  // ---- anchors: the deepest pixel of each class
  const anchors: Partial<Record<SectionClass, [number, number]>> = {};
  const best = new Float32Array(SECTION_CLASSES.length).fill(-1);
  const bestAt = new Int32Array(SECTION_CLASSES.length).fill(-1);
  for (let i = 0; i < labels.length; i++) {
    const c = labels[i];
    if (c === C.background) continue;
    if (depth[i] > best[c]) {
      best[c] = depth[i];
      bestAt[c] = i;
    }
  }
  SECTION_CLASSES.forEach((name, c) => {
    if (c === C.background || bestAt[c] < 0) return;
    anchors[name] = [bestAt[c] % W, Math.floor(bestAt[c] / W)];
  });

  const upper = m.input.jaw === 'upper';
  return {
    width: W,
    height: Hh,
    labels,
    depth,
    mmPerPx,
    plane,
    axisLabels: bl ? { left: 'Vestibular', right: upper ? 'Palatinal' : 'Lingual' } : { left: 'Mezial', right: 'Distal' },
    anchors,
  };
}

/** Two-pass 3-4 chamfer distance transform to the nearest pixel with a different label (in pixels). */
function chamfer(labels: Uint8Array, W: number, H: number): Float32Array {
  const INF = 1e9;
  const d = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = x + y * W;
      const l = labels[i];
      const edge =
        (x > 0 && labels[i - 1] !== l) ||
        (x < W - 1 && labels[i + 1] !== l) ||
        (y > 0 && labels[i - W] !== l) ||
        (y < H - 1 && labels[i + W] !== l);
      d[i] = edge ? 1 : INF;
    }
  }
  const relax = (i: number, j: number, c: number) => {
    if (labels[j] === labels[i] && d[j] + c < d[i]) d[i] = d[j] + c;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = x + y * W;
      if (x > 0) relax(i, i - 1, 1);
      if (y > 0) {
        relax(i, i - W, 1);
        if (x > 0) relax(i, i - W - 1, 1.4142);
        if (x < W - 1) relax(i, i - W + 1, 1.4142);
      }
    }
  }
  for (let y = H - 1; y >= 0; y--) {
    for (let x = W - 1; x >= 0; x--) {
      const i = x + y * W;
      if (x < W - 1) relax(i, i + 1, 1);
      if (y < H - 1) {
        relax(i, i + W, 1);
        if (x < W - 1) relax(i, i + W + 1, 1.4142);
        if (x > 0) relax(i, i + W - 1, 1.4142);
      }
    }
  }
  for (let i = 0; i < d.length; i++) if (d[i] >= INF) d[i] = Math.max(W, H);
  return d;
}
