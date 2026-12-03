/**
 * Nerves, arteries and veins of a tooth as polylines (local space, mm).
 *
 * Every root canal carries a neurovascular bundle: it enters through the apical foramen, runs up the canal centre and
 * branches in the pulp chamber towards each pulp horn. Below the apex the bundle continues through the bone to a
 * trunk: the inferior alveolar canal (lower teeth, running mesio-distally under the apices) or the superior alveolar
 * plexus (upper teeth, rising towards the back). Artery and vein follow the nerve, slightly offset and twisted.
 * Radii are exaggerated for visibility.
 */
import type { ToothModel } from './builder';
import { supportOf } from './layers';
import type { Polyline } from './types';

export interface NeuroVascular {
  nerves: Polyline[];
  arteries: Polyline[];
  veins: Polyline[];
}

type V3 = [number, number, number];

const R = {
  trunk: { nerve: 0.42, artery: 0.24, vein: 0.28, offset: 0.48 },
  canal: { nerve: 0.15, artery: 0.085, vein: 0.1, offset: 0.2 },
  horn: { nerve: 0.075, artery: 0.05, vein: 0.055, offset: 0.12 },
} as const;

/** Builds the neurovascular polylines of a compiled tooth model. */
export function buildNeuroVascular(m: ToothModel): NeuroVascular {
  const out: NeuroVascular = { nerves: [], arteries: [], veins: [] };
  const upper = m.input.jaw === 'upper';
  const minApexY = Math.min(...m.apices.map((a) => a[1]), -m.L);
  const s = supportOf(m);
  const trunkY = Math.max(minApexY - (m.primary ? 1.3 : 1.7), s.bottomY + 1.1);
  const zTrunk = upper ? 0.15 * m.b0 : -0.2 * m.b0;
  const x0 = s.cx - s.hx + 0.02;
  const x1 = s.cx + s.hx - 0.02;

  // Trunk: a gentle line under the apices (upper: rising towards distal, i.e. towards the back of the maxilla).
  const trunk: V3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = x1 + (x0 - x1) * t;
    const y = upper ? trunkY + 0.35 - 0.7 * t * t : trunkY + 0.25 * Math.sin(t * Math.PI);
    trunk.push([x, y, zTrunk]);
  }
  addBundle(out, trunk, R.trunk, 0);

  const horns = m.hornTips.length > 0 ? m.hornTips : [[m.chamberCenter[0], m.pulpRoofY - 0.4, m.chamberCenter[2]] as V3];

  m.canalLines.forEach((line, ci) => {
    const n = line.length / 3;
    if (n < 2) return;
    const canal: V3[] = [];
    for (let i = 0; i < n; i++) canal.push([line[i * 3], line[i * 3 + 1], line[i * 3 + 2]]);
    const apex = canal[0];
    // Below the apex: drop through the bone and curve into the trunk.
    const join: V3 = [apex[0] + (upper ? -0.8 : 0.4), trunkAt(trunk, apex[0]) , zTrunk];
    const below: V3[] = [
      join,
      [apex[0] * 0.6 + join[0] * 0.4, join[1] + (apex[1] - join[1]) * 0.45, apex[2] * 0.5 + zTrunk * 0.5],
      [apex[0], apex[1] - 0.6, apex[2]],
    ];
    const path = [...below, ...canal];
    // Chamber: continue to the chamber centre (single canal teeth) or stop at the chamber floor (multi-rooted).
    const top = path[path.length - 1];
    const cc = m.chamberCenter;
    if (Math.hypot(top[0] - cc[0], top[1] - cc[1], top[2] - cc[2]) > 0.6) path.push([cc[0] * 0.7 + top[0] * 0.3, Math.max(top[1], cc[1]), cc[2] * 0.7 + top[2] * 0.3]);
    addBundle(out, path, R.canal, ci * 1.7);

    // Branches towards the pulp horns (each canal feeds the horns closest to it; single canal feeds all).
    const start = path[path.length - 1];
    const targets = m.canalLines.length > 1 ? horns.filter((h) => nearestCanal(m, h) === ci) : horns;
    targets.forEach((tip, hi) => {
      const end: V3 = [tip[0] * 0.92 + start[0] * 0.08, tip[1] - 0.35, tip[2] * 0.92 + start[2] * 0.08];
      const mid: V3 = [(start[0] + end[0]) / 2, start[1] + (end[1] - start[1]) * 0.55 + 0.15, (start[2] + end[2]) / 2];
      addBundle(out, [start, mid, end], R.horn, ci + hi * 2.3, hi % 2 === 1);
    });
  });
  return out;
}

/** y of the trunk polyline at a given x (linear interpolation). */
function trunkAt(trunk: V3[], x: number): number {
  for (let i = 0; i + 1 < trunk.length; i++) {
    const a = trunk[i];
    const b = trunk[i + 1];
    if ((x <= a[0] && x >= b[0]) || (x >= a[0] && x <= b[0])) {
      const t = (x - a[0]) / (b[0] - a[0] || 1);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return trunk[0][1];
}

function nearestCanal(m: ToothModel, p: readonly number[]): number {
  let best = 0;
  let bd = Infinity;
  m.canalLines.forEach((line, i) => {
    const n = line.length / 3;
    const x = line[(n - 1) * 3];
    const z = line[(n - 1) * 3 + 2];
    const d = (x - p[0]) ** 2 + (z - p[2]) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** Adds a nerve along `path` plus an artery and a vein twisting around it. */
function addBundle(
  out: NeuroVascular,
  path: V3[],
  r: { nerve: number; artery: number; vein: number; offset: number },
  phase: number,
  skipVessels = false,
): void {
  const dense = resample(path, 0.35);
  out.nerves.push({ points: flat(dense), radius: r.nerve });
  if (skipVessels) return;
  out.arteries.push({ points: flat(offsetPath(dense, r.offset, phase, 0.12)), radius: r.artery });
  out.veins.push({ points: flat(offsetPath(dense, r.offset, phase + Math.PI, 0.12)), radius: r.vein });
}

/** Catmull-Rom resampling of a polyline at roughly `step` mm. */
function resample(path: V3[], step: number): V3[] {
  if (path.length < 2) return path;
  const res: V3[] = [];
  const p = (i: number) => path[Math.max(0, Math.min(path.length - 1, i))];
  for (let i = 0; i + 1 < path.length; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let s = 0; s < n; s++) {
      const t = s / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const q: V3 = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        q[a] = 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3);
      }
      res.push(q);
    }
  }
  res.push(path[path.length - 1]);
  return res;
}

/** Offsets a path sideways by `dist`, rotating around it (`twist` turns per mm) — a helix around the centre line. */
function offsetPath(path: V3[], dist: number, phase: number, twist: number): V3[] {
  const res: V3[] = [];
  let s = 0;
  let prevN: V3 | null = null;
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    let tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    if (i > 0) s += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    // Reference normal: previous one projected (parallel transport), else any vector ⟂ tangent.
    let n: V3 = prevN ?? (Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    const d = n[0] * tx + n[1] * ty + n[2] * tz;
    n = [n[0] - d * tx, n[1] - d * ty, n[2] - d * tz];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / nl, n[1] / nl, n[2] / nl];
    prevN = n;
    const bx = ty * n[2] - tz * n[1];
    const by = tz * n[0] - tx * n[2];
    const bz = tx * n[1] - ty * n[0];
    const ang = phase + s * twist * Math.PI * 2;
    const c = Math.cos(ang) * dist;
    const sn = Math.sin(ang) * dist;
    res.push([path[i][0] + n[0] * c + bx * sn, path[i][1] + n[1] * c + by * sn, path[i][2] + n[2] * c + bz * sn]);
  }
  return res;
}

function flat(path: V3[]): Float32Array {
  const a = new Float32Array(path.length * 3);
  path.forEach((p, i) => a.set(p, i * 3));
  return a;
}

/** Squared distance from point p to the segment ab (all xyz). */
export function segDist2(px: number, py: number, pz: number, a: Float32Array, i: number): number {
  const ax = a[i];
  const ay = a[i + 1];
  const az = a[i + 2];
  const ux = a[i + 3] - ax;
  const uy = a[i + 4] - ay;
  const uz = a[i + 5] - az;
  const l2 = ux * ux + uy * uy + uz * uz;
  let t = l2 > 0 ? ((px - ax) * ux + (py - ay) * uy + (pz - az) * uz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - ax - ux * t;
  const dy = py - ay - uy * t;
  const dz = pz - az - uz * t;
  return dx * dx + dy * dy + dz * dz;
}
