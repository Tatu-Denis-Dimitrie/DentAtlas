/**
 * Watertight polygonisation of sampled scalar fields: "dual marching cubes" flavour of surface nets.
 *
 * Classic surface nets place ONE vertex per cell, which produces non-manifold edges on ambiguous cell faces. Here
 * each cell gets one vertex per surface *patch* (the connected groups of crossing edges of its marching-cubes case,
 * with a fixed face-disambiguation rule shared by neighbouring cells), and every crossing grid edge emits a quad
 * between the patch vertices of its 4 cells. In the rare configuration where one patch crosses an ambiguous face
 * twice in BOTH neighbouring cells (two sheets pinched into one dual edge), a vertex per face segment is inserted so
 * the result stays strictly 2-manifold: every edge is shared by exactly two triangles.
 *
 * Vertex position = mean of the patch's edge crossings. Crossings default to linear interpolation of the sampled
 * values; callers can supply an exact crossing solver (used by the layered model, whose solids are max() of terms).
 */
import type { Grid, Region } from './grid';
import type { MeshData } from './types';

/** Corner c of a cell is at offset (c & 1, (c >> 1) & 1, (c >> 2) & 1). */
const EDGE_CORNERS: readonly (readonly [number, number])[] = [
  [0, 1], [2, 3], [4, 5], [6, 7], // x edges
  [0, 2], [1, 3], [4, 6], [5, 7], // y edges
  [0, 4], [1, 5], [2, 6], [3, 7], // z edges
];
const EDGE_AXIS = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
/** Cell faces as cyclic corner loops; face index = axis * 2 + (0 for the low side, 1 for the high side). */
const FACES: readonly (readonly number[])[] = [
  [0, 2, 6, 4],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 1, 3, 2],
  [4, 5, 7, 6],
];

/** PATCH_COUNT[case] = number of surface patches in a cell; EDGE_PATCH[case * 12 + e] = patch of edge e or -1. */
const PATCH_COUNT = new Uint8Array(256);
const EDGE_PATCH = new Int8Array(256 * 12).fill(-1);
/** FACE_EDGES[f] = the 4 edges of face f in loop order (edge q joins corners q and q + 1 of FACES[f]). */
const FACE_EDGES: number[][] = [];
/** AMBIGUOUS[case * 6 + f] = 1 when all 4 edges of face f cross the surface. */
const AMBIGUOUS = new Uint8Array(256 * 6);

function edgeOf(a: number, b: number): number {
  return EDGE_CORNERS.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
}

(function buildTables() {
  for (const f of FACES) FACE_EDGES.push([edgeOf(f[0], f[1]), edgeOf(f[1], f[2]), edgeOf(f[2], f[3]), edgeOf(f[3], f[0])]);
  for (let cs = 0; cs < 256; cs++) {
    const inside = (c: number) => (cs >> c) & 1;
    const parent = Array.from({ length: 12 }, (_, i) => i);
    const find = (x: number): number => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const union = (a: number, b: number) => {
      parent[find(a)] = find(b);
    };
    const crosses = (e: number) => inside(EDGE_CORNERS[e][0]) !== inside(EDGE_CORNERS[e][1]);
    for (let f = 0; f < 6; f++) {
      const corners = FACES[f];
      const edges = FACE_EDGES[f];
      const cr = edges.filter(crosses);
      if (cr.length === 2) union(cr[0], cr[1]);
      else if (cr.length === 4) {
        AMBIGUOUS[cs * 6 + f] = 1;
        // Ambiguous face: the inside region is connected through the face centre, so the surface wraps each
        // OUTSIDE corner separately. Keeps thin solid shells connected.
        for (let q = 0; q < 4; q++) if (!inside(corners[q])) union(edges[(q + 3) % 4], edges[q]);
      }
    }
    const ids = new Map<number, number>();
    for (let e = 0; e < 12; e++) {
      if (!crosses(e)) continue;
      const r = find(e);
      if (!ids.has(r)) ids.set(r, ids.size);
      EDGE_PATCH[cs * 12 + e] = ids.get(r)!;
    }
    PATCH_COUNT[cs] = ids.size;
  }
})();

/** On ambiguous face f of a cell with case `cs`, the edge paired with `e` by the face rule. */
function facePartner(cs: number, f: number, e: number): number {
  const corners = FACES[f];
  const edges = FACE_EDGES[f];
  for (let q = 0; q < 4; q++) {
    if ((cs >> corners[q]) & 1) continue; // inside corner
    const a = edges[(q + 3) % 4];
    const b = edges[q];
    if (a === e) return b;
    if (b === e) return a;
  }
  return -1;
}

/** The same grid edge seen from the neighbour cell across the face perpendicular to `axis` (neighbour at dir = ±1). */
function neighbourEdge(e: number, axis: number, dir: number): number {
  const bit = 1 << axis;
  const [a, b] = EDGE_CORNERS[e];
  return edgeOf(dir > 0 ? a & ~bit : a | bit, dir > 0 ? b & ~bit : b | bit);
}

export interface ExtractOptions {
  /** Voxel region to polygonise (inclusive). Voxels on its boundary are treated as outside. Default: whole grid. */
  region?: Region;
  /**
   * Exact crossing parameter t ∈ [0, 1] on the grid edge from voxel `a` to voxel `b` (full-grid indices,
   * `b = a + stride(axis)`), given the sampled values. Default: linear interpolation.
   */
  crossing?: (a: number, b: number, axis: number, fa: number, fb: number) => number;
  /** Outward normal (any length) at a vertex. Default: gradient of the sampled field. */
  normalAt?: (x: number, y: number, z: number, out: Float64Array) => void;
}

const EMPTY_MESH = (): MeshData => ({
  positions: new Float32Array(0),
  normals: new Float32Array(0),
  indices: new Uint32Array(0),
});

/** Polygonises the zero level set of `field` (negative = inside). */
export function extractSurface(grid: Grid, field: Float32Array, opts: ExtractOptions = {}): MeshData {
  const { nx, ny, nz, h, x0, y0, z0 } = grid;
  const [i0, i1, j0, j1, k0, k1] = opts.region ?? [0, nx - 1, 0, ny - 1, 0, nz - 1];
  const rx = i1 - i0 + 1;
  const ry = j1 - j0 + 1;
  const rz = k1 - k0 + 1;
  if (rx < 3 || ry < 3 || rz < 3) return EMPTY_MESH();
  const gsy = nx;
  const gsz = nx * ny;
  const lsy = rx;
  const lsz = rx * ry;
  const nLocal = rx * ry * rz;

  // Inside flags (local indexing); the region boundary is forced outside so the surface is closed.
  const inside = new Uint8Array(nLocal);
  let anyInside = false;
  for (let k = 1; k < rz - 1; k++) {
    for (let j = 1; j < ry - 1; j++) {
      let l = 1 + lsy * j + lsz * k;
      let g = i0 + 1 + gsy * (j0 + j) + gsz * (k0 + k);
      for (let i = 1; i < rx - 1; i++, l++, g++) {
        if (field[g] < 0) {
          inside[l] = 1;
          anyInside = true;
        }
      }
    }
  }
  if (!anyInside) return EMPTY_MESH();

  const cornerL = new Int32Array(8);
  const cornerG = new Int32Array(8);
  for (let c = 0; c < 8; c++) {
    cornerL[c] = (c & 1) + ((c >> 1) & 1) * lsy + ((c >> 2) & 1) * lsz;
    cornerG[c] = (c & 1) + ((c >> 1) & 1) * gsy + ((c >> 2) & 1) * gsz;
  }
  const axisStrideL = [1, lsy, lsz];
  const axisStrideG = [1, gsy, gsz];
  const localToGlobal = (l: number): number => {
    const k = Math.floor(l / lsz);
    const r = l - k * lsz;
    const j = Math.floor(r / lsy);
    const i = r - j * lsy;
    return i0 + i + gsy * (j0 + j) + gsz * (k0 + k);
  };

  const cellBase = new Int32Array(nLocal).fill(-1);
  const cellCase = new Uint8Array(nLocal);
  // Edge crossing cache: t for edge (lower voxel l, axis a) at l * 3 + a; -1 = not computed yet.
  const edgeT = new Float32Array(nLocal * 3).fill(-1);

  let cap = 4096;
  let pos = new Float32Array(cap * 3);
  let nrm = new Float32Array(cap * 3);
  let nv = 0;
  const sums = new Float64Array(4 * 4); // up to 4 patches: x, y, z, count
  const n3 = new Float64Array(3);
  const crossing = opts.crossing;
  const normalAt = opts.normalAt;

  const grow = (need: number) => {
    if (need <= cap) return;
    while (cap < need) cap *= 2;
    const p2 = new Float32Array(cap * 3);
    p2.set(pos);
    pos = p2;
    const n2 = new Float32Array(cap * 3);
    n2.set(nrm);
    nrm = n2;
  };
  /** Writes a unit normal for vertex v (computed at its position; `cell` = local cell for the default gradient). */
  const setNormal = (v: number, cell: number) => {
    const o = v * 3;
    const vx = pos[o];
    const vy = pos[o + 1];
    const vz = pos[o + 2];
    if (normalAt) normalAt(vx, vy, vz, n3);
    else {
      const g = localToGlobal(cell);
      const k = Math.floor(g / gsz);
      const r = g - k * gsz;
      const j = Math.floor(r / gsy);
      cellGradient(field, nx, ny, nz, h, r - j * gsy, j, k, vx, vy, vz, x0, y0, z0, n3);
    }
    let len = Math.sqrt(n3[0] * n3[0] + n3[1] * n3[1] + n3[2] * n3[2]);
    if (!(len > 1e-12)) {
      n3[0] = 0;
      n3[1] = 1;
      n3[2] = 0;
      len = 1;
    }
    nrm[o] = n3[0] / len;
    nrm[o + 1] = n3[1] / len;
    nrm[o + 2] = n3[2] / len;
  };

  const edgeParam = (l: number, g: number, axis: number): number => {
    const key = l * 3 + axis;
    const cached = edgeT[key];
    if (cached >= 0) return cached;
    const gb = g + axisStrideG[axis];
    let fa = field[g];
    let fb = field[gb];
    const ia = inside[l];
    // Forced-outside boundary voxels may carry negative raw values: clamp them to "just outside".
    if (ia) {
      if (fb < 0) fb = 1e-6;
      if (fa >= 0) fa = -1e-6;
    } else {
      if (fa < 0) fa = 1e-6;
      if (fb >= 0) fb = -1e-6;
    }
    let t = crossing ? crossing(g, gb, axis, fa, fb) : fa / (fa - fb);
    if (!(t >= 0)) t = 0;
    else if (t > 1) t = 1;
    edgeT[key] = t;
    return t;
  };
  /** World position of the crossing on edge (local lower voxel l, axis) into out[0..2]. */
  const edgePoint = (l: number, axis: number, out: Float64Array) => {
    const g = localToGlobal(l);
    const t = edgeParam(l, g, axis);
    const k = Math.floor(g / gsz);
    const r = g - k * gsz;
    const j = Math.floor(r / gsy);
    const i = r - j * gsy;
    out[0] = x0 + (i + (axis === 0 ? t : 0)) * h;
    out[1] = y0 + (j + (axis === 1 ? t : 0)) * h;
    out[2] = z0 + (k + (axis === 2 ? t : 0)) * h;
  };

  for (let k = 0; k < rz - 1; k++) {
    for (let j = 0; j < ry - 1; j++) {
      let l = lsy * j + lsz * k;
      let g = i0 + gsy * (j0 + j) + gsz * (k0 + k);
      for (let i = 0; i < rx - 1; i++, l++, g++) {
        let cs = 0;
        for (let c = 0; c < 8; c++) cs |= inside[l + cornerL[c]] << c;
        if (cs === 0 || cs === 255) continue;
        const np = PATCH_COUNT[cs];
        cellCase[l] = cs;
        cellBase[l] = nv;
        grow(nv + np);
        sums.fill(0);
        const bx = x0 + (i0 + i) * h;
        const by = y0 + (j0 + j) * h;
        const bz = z0 + (k0 + k) * h;
        for (let e = 0; e < 12; e++) {
          const p = EDGE_PATCH[cs * 12 + e];
          if (p < 0) continue;
          const ca = EDGE_CORNERS[e][0];
          const axis = EDGE_AXIS[e];
          const t = edgeParam(l + cornerL[ca], g + cornerG[ca], axis);
          let px = bx + (ca & 1) * h;
          let py = by + ((ca >> 1) & 1) * h;
          let pz = bz + ((ca >> 2) & 1) * h;
          if (axis === 0) px += t * h;
          else if (axis === 1) py += t * h;
          else pz += t * h;
          const s = p * 4;
          sums[s] += px;
          sums[s + 1] += py;
          sums[s + 2] += pz;
          sums[s + 3] += 1;
        }
        for (let p = 0; p < np; p++) {
          const s = p * 4;
          const inv = 1 / sums[s + 3];
          const o = (nv + p) * 3;
          pos[o] = sums[s] * inv;
          pos[o + 1] = sums[s + 1] * inv;
          pos[o + 2] = sums[s + 2] * inv;
          setNormal(nv + p, l);
        }
        nv += np;
      }
    }
  }

  // Quads: one per crossing grid edge, between the patch vertices of the 4 cells around it.
  let icap = Math.max(1024, nv * 6);
  let idx = new Uint32Array(icap);
  let ni = 0;
  const pushTri = (a: number, b: number, c: number) => {
    if (ni + 3 > icap) {
      icap *= 2;
      const i2 = new Uint32Array(icap);
      i2.set(idx);
      idx = i2;
    }
    idx[ni++] = a;
    idx[ni++] = b;
    idx[ni++] = c;
  };
  // For axis a, the 4 cells around the edge (in CCW order about +a) as local offsets, and the edge index inside each.
  const quadCells = [
    [-lsy - lsz, -lsz, 0, -lsy],
    [-lsz - 1, -1, 0, -lsz],
    [-1 - lsy, -lsy, 0, -1],
  ];
  const quadEdges = [
    [3, 2, 0, 1],
    [7, 5, 4, 6],
    [11, 10, 8, 9],
  ];
  // The two other axes (b, c) with b × c = a.
  const otherAxes = [
    [1, 2],
    [2, 0],
    [0, 1],
  ];
  const q = new Int32Array(4);
  const lim = [rx - 1, ry - 1, rz - 1];
  const faceVerts = new Map<number, number>();
  const keyScale = nLocal * 3;
  const pa = new Float64Array(3);
  const pb = new Float64Array(3);
  const poly: number[] = [];
  for (let k = 0; k < rz; k++) {
    for (let j = 0; j < ry; j++) {
      let l = lsy * j + lsz * k;
      for (let i = 0; i < rx; i++, l++) {
        const a = inside[l];
        for (let axis = 0; axis < 3; axis++) {
          // Edges leave the region at its far faces; a crossing always has one interior (inside) endpoint, so the
          // 4 cells around it exist.
          if ((axis === 0 ? i : axis === 1 ? j : k) >= lim[axis]) continue;
          const b = inside[l + axisStrideL[axis]];
          if (a === b) continue;
          const cells = quadCells[axis];
          const edges = quadEdges[axis];
          let ok = true;
          for (let c = 0; c < 4; c++) {
            const cl = l + cells[c];
            const base = cellBase[cl];
            const pe = base < 0 ? -1 : EDGE_PATCH[cellCase[cl] * 12 + edges[c]];
            if (pe < 0) {
              ok = false;
              break;
            }
            q[c] = base + pe;
          }
          if (!ok) continue;

          // Detect pinched dual edges (see header) on the 4 sides of the quad.
          let conflicts = 0;
          const ins = [-1, -1, -1, -1];
          for (let s = 0; s < 4; s++) {
            const A = l + cells[s];
            const caseA = cellCase[A];
            const d = s & 1 ? otherAxes[axis][1] : otherAxes[axis][0];
            const dir = s < 2 ? 1 : -1;
            const fA = d * 2 + (dir > 0 ? 1 : 0);
            if (!AMBIGUOUS[caseA * 6 + fA]) continue;
            const eA = edges[s];
            const partner = facePartner(caseA, fA, eA);
            let other = -1;
            for (const e of FACE_EDGES[fA]) if (e !== eA && e !== partner) other = e;
            const pE = EDGE_PATCH[caseA * 12 + eA];
            if (other < 0 || EDGE_PATCH[caseA * 12 + other] !== pE) continue;
            const B = l + cells[(s + 1) & 3];
            const caseB = cellCase[B];
            const oB = neighbourEdge(other, d, dir);
            if (EDGE_PATCH[caseB * 12 + oB] !== EDGE_PATCH[caseB * 12 + edges[(s + 1) & 3]]) continue;
            // Pinched: give this face segment (E + its partner) its own vertex.
            const lp = A + cornerL[EDGE_CORNERS[partner][0]];
            const idE = l * 3 + axis;
            const idP = lp * 3 + EDGE_AXIS[partner];
            const key = Math.min(idE, idP) * keyScale + Math.max(idE, idP);
            let fv = faceVerts.get(key);
            if (fv === undefined) {
              fv = nv++;
              grow(nv);
              edgePoint(l, axis, pa);
              edgePoint(lp, EDGE_AXIS[partner], pb);
              pos[fv * 3] = (pa[0] + pb[0]) / 2;
              pos[fv * 3 + 1] = (pa[1] + pb[1]) / 2;
              pos[fv * 3 + 2] = (pa[2] + pb[2]) / 2;
              setNormal(fv, A);
              faceVerts.set(key, fv);
            }
            ins[s] = fv;
            conflicts++;
          }

          if (conflicts === 0) {
            // Inside at the lower end => outward normal along +axis => keep CCW order.
            const v0 = q[0];
            const v1 = a ? q[1] : q[3];
            const v2 = q[2];
            const v3 = a ? q[3] : q[1];
            // Split along the shorter diagonal.
            if (dist2(pos, v0, v2) <= dist2(pos, v1, v3)) {
              pushTri(v0, v1, v2);
              pushTri(v0, v2, v3);
            } else {
              pushTri(v0, v1, v3);
              pushTri(v1, v2, v3);
            }
            continue;
          }
          // Polygon with inserted face vertices, fanned around its centroid (no diagonal can duplicate an edge).
          poly.length = 0;
          for (let s = 0; s < 4; s++) {
            poly.push(q[s]);
            if (ins[s] >= 0) poly.push(ins[s]);
          }
          if (!a) poly.reverse();
          const cv = nv++;
          grow(nv);
          let cx = 0;
          let cy = 0;
          let cz = 0;
          let mx = 0;
          let my = 0;
          let mz = 0;
          for (const v of poly) {
            cx += pos[v * 3];
            cy += pos[v * 3 + 1];
            cz += pos[v * 3 + 2];
            mx += nrm[v * 3];
            my += nrm[v * 3 + 1];
            mz += nrm[v * 3 + 2];
          }
          const ml = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
          pos[cv * 3] = cx / poly.length;
          pos[cv * 3 + 1] = cy / poly.length;
          pos[cv * 3 + 2] = cz / poly.length;
          nrm[cv * 3] = mx / ml;
          nrm[cv * 3 + 1] = my / ml;
          nrm[cv * 3 + 2] = mz / ml;
          for (let p = 0; p < poly.length; p++) pushTri(cv, poly[p], poly[(p + 1) % poly.length]);
        }
      }
    }
  }
  return {
    positions: pos.slice(0, nv * 3),
    normals: nrm.slice(0, nv * 3),
    indices: idx.slice(0, ni),
  };
}

function dist2(p: Float32Array, a: number, b: number): number {
  const dx = p[a * 3] - p[b * 3];
  const dy = p[a * 3 + 1] - p[b * 3 + 1];
  const dz = p[a * 3 + 2] - p[b * 3 + 2];
  return dx * dx + dy * dy + dz * dz;
}

/** Gradient of the sampled field inside cell (i, j, k) at (x, y, z): trilinear blend of corner central differences. */
function cellGradient(
  f: Float32Array,
  nx: number,
  ny: number,
  nz: number,
  h: number,
  i: number,
  j: number,
  k: number,
  x: number,
  y: number,
  z: number,
  x0: number,
  y0: number,
  z0: number,
  out: Float64Array,
): void {
  const tx = Math.min(1, Math.max(0, (x - (x0 + i * h)) / h));
  const ty = Math.min(1, Math.max(0, (y - (y0 + j * h)) / h));
  const tz = Math.min(1, Math.max(0, (z - (z0 + k * h)) / h));
  const sy = nx;
  const sz = nx * ny;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  for (let c = 0; c < 8; c++) {
    const di = c & 1;
    const dj = (c >> 1) & 1;
    const dk = (c >> 2) & 1;
    const ii = Math.min(nx - 1, i + di);
    const jj = Math.min(ny - 1, j + dj);
    const kk = Math.min(nz - 1, k + dk);
    const w = (di ? tx : 1 - tx) * (dj ? ty : 1 - ty) * (dk ? tz : 1 - tz);
    const id = ii + sy * jj + sz * kk;
    const v = f[id];
    gx += w * (ii > 0 && ii < nx - 1 ? 0.5 * (f[id + 1] - f[id - 1]) : ii > 0 ? v - f[id - 1] : f[id + 1] - v);
    gy += w * (jj > 0 && jj < ny - 1 ? 0.5 * (f[id + sy] - f[id - sy]) : jj > 0 ? v - f[id - sy] : f[id + sy] - v);
    gz += w * (kk > 0 && kk < nz - 1 ? 0.5 * (f[id + sz] - f[id - sz]) : kk > 0 ? v - f[id - sz] : f[id + sz] - v);
  }
  out[0] = gx;
  out[1] = gy;
  out[2] = gz;
}

/** Number of triangles of a mesh. */
export function triangleCount(m: MeshData): number {
  return m.indices.length / 3;
}

/**
 * Checks that every undirected edge is shared by exactly two triangles (closed 2-manifold) and that no triangle
 * references an out-of-range vertex. Returns the number of bad edges (0 = watertight).
 */
export function countNonManifoldEdges(m: MeshData): number {
  const nv = m.positions.length / 3;
  const counts = new Map<number, number>();
  const idx = m.indices;
  let bad = 0;
  for (let t = 0; t < idx.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const a = idx[t + e];
      const b = idx[t + ((e + 1) % 3)];
      if (a >= nv || b >= nv) bad++;
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = lo * nv + hi;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  for (const c of counts.values()) if (c !== 2) bad++;
  return bad;
}

/** Total surface area of a mesh (mm²). */
export function meshArea(m: MeshData): number {
  const p = m.positions;
  const idx = m.indices;
  let area = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3;
    const b = idx[t + 1] * 3;
    const c = idx[t + 2] * 3;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    area += 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
  }
  return area;
}

/** Signed volume of a closed mesh (positive when triangles are CCW seen from outside). */
export function meshVolume(m: MeshData): number {
  const p = m.positions;
  const idx = m.indices;
  let vol = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3;
    const b = idx[t + 1] * 3;
    const c = idx[t + 2] * 3;
    vol +=
      p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) -
      p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) +
      p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return vol / 6;
}
