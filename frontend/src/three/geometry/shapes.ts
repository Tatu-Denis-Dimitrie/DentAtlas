/**
 * Signed distance fields of a compiled ToothModel (pure, allocation-free hot paths; runs in workers and in node).
 *
 *  - `toothField(m, x, y, z)`: outer surface of the tooth (enamel + cementum), negative inside, ≈ distance in mm.
 *  - `pulpField(m, x, y, z)`:  pulp chamber + horns + root canals (opening at the apical foramina).
 *  - `cejY(m, x, z)`:          height of the wavy cemento-enamel junction above (x, z).
 *  - `enamelThickness`, `cementumThickness`: layer thickness functions (mm).
 *
 * The fields are kept close to Lipschitz-1 (first-order normalisation of lofted and height-field terms) so offsets in
 * millimetres are meaningful and narrow-band sampling is safe.
 */
import type { ToothModel, RootChain } from './builder';
import { evalLut, type Lut } from './curves';
import { clamp, smax, smaxWeight, smin, smoothstep } from './math';

const SC = new Float64Array(16);
const TOP = new Float64Array(3);

/**
 * Distance to a lofted body: superelliptic cross-sections from the LUT channels
 * 0 xM, 1 xD, 2 zB, 3 zL, 4 squareness, 5 cx, 6 cz, 7 shear. First-order (F − 1)/|∇F| distance.
 */
export function loftDistance(lut: Lut, x: number, y: number, z: number): number {
  const sc = SC;
  evalLut(lut, y, sc);
  const cx = sc[10];
  const dcx = sc[11];
  const cz = sc[12];
  const dcz = sc[13];
  const k = sc[14];
  const dk = sc[15];
  const dz = z - cz;
  const dx = x - cx - k * dz;
  const right = dx >= 0;
  const a = right ? sc[0] : sc[2];
  const da = right ? sc[1] : sc[3];
  const front = dz >= 0;
  const b = front ? sc[4] : sc[6];
  const db = front ? sc[5] : sc[7];
  const s = sc[8];
  const ds = sc[9];
  const ia = 1 / (a > 1e-3 ? a : 1e-3);
  const ib = 1 / (b > 1e-3 ? b : 1e-3);
  const X = dx * ia;
  const Z = dz * ib;
  const X2 = X * X;
  const Z2 = Z * Z;
  const F2 = Math.sqrt(X2 + Z2 + 1e-12);
  const F4 = Math.sqrt(Math.sqrt(X2 * X2 + Z2 * Z2 + 1e-24));
  const F = F2 + s * (F4 - F2);
  const iF2 = 1 / F2;
  const iF43 = 1 / (F4 * F4 * F4);
  const FX = X * iF2 + s * (X * X2 * iF43 - X * iF2);
  const FZ = Z * iF2 + s * (Z * Z2 * iF43 - Z * iF2);
  const gx = FX * ia;
  const gz = -FX * k * ia + FZ * ib;
  const dXdy = (-dcx - dk * dz + k * dcz - X * da) * ia;
  const dZdy = (-dcz - Z * db) * ib;
  const gy = FX * dXdy + FZ * dZdy + (F4 - F2) * ds;
  let g = Math.sqrt(gx * gx + gy * gy + gz * gz);
  if (g < 0.05) g = 0.05;
  return (F - 1) / g;
}

/** Occlusal / incisal height h(x, z) and its gradient into TOP = [h, ∂h/∂x, ∂h/∂z]. */
function topHeight(m: ToothModel, x: number, z: number): void {
  if (m.topMode === 'incisal') {
    const ia = 1 / m.A;
    const t = x * ia;
    TOP[0] = m.edgeY - m.edgeCurve * t * t;
    TOP[1] = -2 * m.edgeCurve * t * ia;
    TOP[2] = 0;
    return;
  }
  let h = -1e9;
  let hx = 0;
  let hz = 0;
  const kc = m.kCusp;
  const c = m.cusps;
  for (let i = 0; i < c.length; i += 8) {
    const dx = x - c[i];
    const dz = z - c[i + 1];
    const sx = dx > 0 ? c[i + 3] : c[i + 4];
    const sz = dz > 0 ? c[i + 5] : c[i + 6];
    const rho = c[i + 7];
    const ex = dx * sx;
    const ez = dz * sz;
    const r = Math.sqrt(ex * ex + ez * ez + rho * rho);
    const hc = c[i + 2] - (r - rho);
    const ir = 1 / r;
    const gx = -ex * sx * ir;
    const gz = -ez * sz * ir;
    if (h < -1e8) {
      h = hc;
      hx = gx;
      hz = gz;
    } else {
      const w = smaxWeight(hc, h, kc);
      h = smax(hc, h, kc);
      hx = w * gx + (1 - w) * hx;
      hz = w * gz + (1 - w) * hz;
    }
  }
  const rg = m.ridges;
  for (let i = 0; i < rg.length; i += 8) {
    const ax = rg[i];
    const az = rg[i + 1];
    const ay = rg[i + 2];
    const bx = rg[i + 3];
    const bz = rg[i + 4];
    const by = rg[i + 5];
    const slope = rg[i + 6];
    const rho = rg[i + 7];
    const ux = bx - ax;
    const uz = bz - az;
    const il = 1 / (ux * ux + uz * uz + 1e-12);
    let t = ((x - ax) * ux + (z - az) * uz) * il;
    const inside = t > 0 && t < 1;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x - (ax + ux * t);
    const pz = z - (az + uz * t);
    const d = Math.sqrt(px * px + pz * pz + rho * rho);
    const hr = ay + (by - ay) * t - slope * (d - rho);
    const id = 1 / d;
    let gx = -slope * px * id;
    let gz = -slope * pz * id;
    if (inside) {
      gx += (by - ay) * ux * il;
      gz += (by - ay) * uz * il;
    }
    if (h < -1e8) {
      h = hr;
      hx = gx;
      hz = gz;
    } else {
      const w = smaxWeight(hr, h, kc);
      h = smax(hr, h, kc);
      hx = w * gx + (1 - w) * hx;
      hz = w * gz + (1 - w) * hz;
    }
  }
  // Floor of the fossae.
  {
    const w = smaxWeight(m.floorY, h, kc * 0.8);
    h = smax(m.floorY, h, kc * 0.8);
    hx *= 1 - w;
    hz *= 1 - w;
  }
  // Fissures: subtract the deepest groove bump (max, not sum, so junctions are not doubled).
  const gr = m.grooves;
  let best = 0;
  let bgx = 0;
  let bgz = 0;
  for (let i = 0; i < gr.length; i += 6) {
    const ax = gr[i];
    const az = gr[i + 1];
    const ux = gr[i + 2] - ax;
    const uz = gr[i + 3] - az;
    const w = gr[i + 5];
    // quick reject
    const mnx = (ux < 0 ? ax + ux : ax) - w;
    const mxx = (ux < 0 ? ax : ax + ux) + w;
    const mnz = (uz < 0 ? az + uz : az) - w;
    const mxz = (uz < 0 ? az : az + uz) + w;
    if (x < mnx || x > mxx || z < mnz || z > mxz) continue;
    const il = 1 / (ux * ux + uz * uz + 1e-12);
    let t = ((x - ax) * ux + (z - az) * uz) * il;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x - (ax + ux * t);
    const pz = z - (az + uz * t);
    const d2 = (px * px + pz * pz) / (w * w);
    if (d2 >= 1) continue;
    const q = 1 - d2;
    const v = gr[i + 4] * q * q;
    if (v > best) {
      best = v;
      // d(v)/dx = depth * 2q * (-2 px / w²)
      const f = (gr[i + 4] * 2 * q * -2) / (w * w);
      bgx = f * px;
      bgz = f * pz;
    }
  }
  const pt = m.pits;
  for (let i = 0; i < pt.length; i += 4) {
    const px = x - pt[i];
    const pz = z - pt[i + 1];
    const w = pt[i + 3];
    const d2 = (px * px + pz * pz) / (w * w);
    if (d2 >= 1) continue;
    const q = 1 - d2;
    const v = pt[i + 2] * q * q;
    if (v > best) {
      best = v;
      const f = (pt[i + 2] * 2 * q * -2) / (w * w);
      bgx = f * px;
      bgz = f * pz;
    }
  }
  TOP[0] = h - best;
  TOP[1] = hx - bgx;
  TOP[2] = hz - bgz;
}

/** Ellipsoid distance approximation (accurate near the surface). */
function ellipsoid(px: number, py: number, pz: number, rx: number, ry: number, rz: number): number {
  const ax = px / rx;
  const ay = py / ry;
  const az = pz / rz;
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / rx;
  const by = ay / ry;
  const bz = az / rz;
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  if (k1 < 1e-9) return -Math.min(rx, ry, rz);
  return (k0 * (k0 - 1)) / k1;
}

/** Tapered capsule (radius varies linearly from ra at a to rb at b). */
function capsuleDist(
  x: number,
  y: number,
  z: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  ra: number,
  rb: number,
): number {
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const px = x - ax;
  const py = y - ay;
  const pz = z - az;
  const l2 = ux * ux + uy * uy + uz * uz;
  let t = l2 > 0 ? (px * ux + py * uy + pz * uz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = px - ux * t;
  const qy = py - uy * t;
  const qz = pz - uz * t;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t);
}

/** Distance from (x, y, z) to a box (lower bound helper for culling). */
function boxDist(x: number, y: number, z: number, mn: readonly number[], mx: readonly number[]): number {
  const dx = Math.max(mn[0] - x, 0, x - mx[0]);
  const dy = Math.max(mn[1] - y, 0, y - mx[1]);
  const dz = Math.max(mn[2] - z, 0, z - mx[2]);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Distance to a root chain (tapered elliptical tube), first-order corrected for the anisotropic scaling. */
export function chainDist(rc: RootChain, x: number, y: number, z: number): number {
  const s = rc.s;
  const xs = x * s;
  const zs = z / s;
  const nd = rc.nodes;
  let best = 1e9;
  let nx = 0;
  let ny = 1;
  let nz = 0;
  for (let i = 0; i < rc.n - 1; i++) {
    const o = i * 4;
    const ax = nd[o];
    const ay = nd[o + 1];
    const az = nd[o + 2];
    const ra = nd[o + 3];
    const ux = nd[o + 4] - ax;
    const uy = nd[o + 5] - ay;
    const uz = nd[o + 6] - az;
    const rb = nd[o + 7];
    const px = xs - ax;
    const py = y - ay;
    const pz = zs - az;
    const l2 = ux * ux + uy * uy + uz * uz;
    let t = l2 > 0 ? (px * ux + py * uy + pz * uz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - ux * t;
    const qy = py - uy * t;
    const qz = pz - uz * t;
    const len = Math.sqrt(qx * qx + qy * qy + qz * qz);
    const d = len - (ra + (rb - ra) * t);
    if (d < best) {
      best = d;
      const il = len > 1e-9 ? 1 / len : 0;
      nx = qx * il;
      ny = qy * il;
      nz = qz * il;
    }
  }
  const gx = nx * s;
  const gz = nz / s;
  const g = Math.sqrt(gx * gx + ny * ny + gz * gz);
  return g > 1e-6 ? best / g : best;
}

/** Outer surface SDF of the tooth (negative inside). */
export function toothField(m: ToothModel, x: number, y: number, z: number): number {
  let d = loftDistance(m.lut, x, y, z);
  if (Number.isNaN(m.bottomY)) {
    const cap = m.loftY0 - y;
    if (cap > d) d = cap;
  } else {
    d = smax(d, m.bottomY - y, m.kBottom);
  }
  if (y > m.topCullY) {
    topHeight(m, x, z);
    const ft = (y - TOP[0]) / Math.sqrt(1 + TOP[1] * TOP[1] + TOP[2] * TOP[2]);
    const k = m.kTopD + (m.kTopM - m.kTopD) * smoothstep(-0.6 * m.A, 0.6 * m.A, x);
    d = smax(d, ft, k);
  }
  const capTop = y - m.loftY1;
  if (capTop > d) d = capTop;
  const bl = m.blobs;
  for (let i = 0; i < bl.length; i += 8) {
    const op = bl[i];
    const k = bl[i + 7];
    const px = x - bl[i + 1];
    const py = y - bl[i + 2];
    const pz = z - bl[i + 3];
    const rmax = Math.max(bl[i + 4], bl[i + 5], bl[i + 6]);
    const lb = Math.sqrt(px * px + py * py + pz * pz) - rmax;
    if (op > 0) {
      if (lb > d + k) continue;
      d = smin(d, ellipsoid(px, py, pz, bl[i + 4], bl[i + 5], bl[i + 6]), k);
    } else {
      if (lb > k - d) continue;
      d = smax(d, -ellipsoid(px, py, pz, bl[i + 4], bl[i + 5], bl[i + 6]), k);
    }
  }
  const cp = m.capsules;
  for (let i = 0; i < cp.length; i += 10) {
    const op = cp[i];
    const k = cp[i + 9];
    const e = capsuleDist(x, y, z, cp[i + 1], cp[i + 2], cp[i + 3], cp[i + 4], cp[i + 5], cp[i + 6], cp[i + 7], cp[i + 8]);
    if (op > 0) d = smin(d, e, k);
    else d = smax(d, -e, k);
  }
  const kr = m.kRoot;
  for (let r = 0; r < m.roots.length; r++) {
    const rc = m.roots[r];
    if (boxDist(x, y, z, rc.min, rc.max) > d + kr) continue;
    d = smin(d, chainDist(rc, x, y, z), kr);
  }
  return d;
}

/** Pulp SDF: lofted chamber/canal + horns + canal chains (negative inside). */
export function pulpField(m: ToothModel, x: number, y: number, z: number): number {
  let d = loftDistance(m.pulpLut, x, y, z);
  d = smax(d, y - m.pulpRoofY, 0.9);
  if (m.canals.length > 0) d = smax(d, m.pulpFloorY - y, 0.9);
  else {
    const cap = m.pulpY0 - y;
    if (cap > d) d = cap;
  }
  const hn = m.horns;
  for (let i = 0; i < hn.length; i += 10) {
    const e = capsuleDist(x, y, z, hn[i + 1], hn[i + 2], hn[i + 3], hn[i + 4], hn[i + 5], hn[i + 6], hn[i + 7], hn[i + 8]);
    d = smin(d, e, hn[i + 9]);
  }
  for (let r = 0; r < m.canals.length; r++) {
    const rc = m.canals[r];
    if (boxDist(x, y, z, rc.min, rc.max) > d + 0.7) continue;
    d = smin(d, chainDist(rc, x, y, z), 0.7);
  }
  return d;
}

/** Height of the cemento-enamel junction above (x, z): 0 on the facial/lingual, rising on the proximal surfaces. */
export function cejY(m: ToothModel, x: number, z: number): number {
  const X = x / m.a0;
  const Z = z / m.b0;
  const X2 = X * X;
  const w = X2 / (X2 + Z * Z + 1e-9);
  return (x >= 0 ? m.cejM : m.cejD) * w * w * (3 - 2 * w);
}

/** Enamel thickness (mm) at a point of the crown, given its height above the local CEJ. */
export function enamelThickness(m: ToothModel, yRel: number): number {
  const e = m.enamel;
  const span = Math.max(1, m.H);
  const uu = clamp(yRel / span, 0, 1);
  return e.cej + (e.axial - e.cej) * smoothstep(0, 0.32, uu) + (e.top - e.axial) * smoothstep(0.5, 0.97, uu);
}

/** Cementum thickness (mm, exaggerated for visibility), thicker towards the apex. */
export function cementumThickness(m: ToothModel, y: number): number {
  const v = clamp(-y / m.L, 0, 1);
  return 0.3 + 0.28 * v * v;
}

/** Thickness of the outer hard layer at a point: enamel above the CEJ, cementum below (continuous at the CEJ). */
export function outerThickness(m: ToothModel, y: number, yRel: number): number {
  return yRel >= 0 ? enamelThickness(m, yRel) : cementumThickness(m, y);
}
