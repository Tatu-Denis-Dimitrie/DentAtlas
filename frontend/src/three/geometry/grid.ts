/**
 * Regular voxel grids and narrow-band sampling of signed distance fields.
 *
 * `sampleField` evaluates a field exactly only where it matters (close to the levels the caller needs) and fills
 * the rest by trilinear interpolation of a coarse grid. This relies on the field being (approximately) Lipschitz-1,
 * which every SDF of this engine is designed to be; a safety factor covers the small violations of smooth blends.
 */

/** Voxel grid: voxel (i, j, k) sits at (x0 + i·h, y0 + j·h, z0 + k·h). Index = i + nx·(j + ny·k). */
export interface Grid {
  nx: number;
  ny: number;
  nz: number;
  x0: number;
  y0: number;
  z0: number;
  h: number;
}

/** Inclusive voxel index range [i0, i1, j0, j1, k0, k1]. */
export type Region = [number, number, number, number, number, number];

/** A grid covering [min, max] padded by `pad` voxels on every side. */
export function makeGrid(min: readonly number[], max: readonly number[], h: number, pad = 2): Grid {
  const x0 = min[0] - pad * h;
  const y0 = min[1] - pad * h;
  const z0 = min[2] - pad * h;
  const nx = Math.max(3, Math.ceil((max[0] - min[0]) / h) + 2 * pad + 1);
  const ny = Math.max(3, Math.ceil((max[1] - min[1]) / h) + 2 * pad + 1);
  const nz = Math.max(3, Math.ceil((max[2] - min[2]) / h) + 2 * pad + 1);
  return { nx, ny, nz, x0, y0, z0, h };
}

/** Number of voxels of a grid. */
export function gridSize(g: Grid): number {
  return g.nx * g.ny * g.nz;
}

/** The voxel region of `g` covering the box [min, max] (clamped to the grid) padded by `pad` voxels. */
export function regionOf(g: Grid, min: readonly number[], max: readonly number[], pad = 2): Region {
  const lo = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / g.h) - pad));
  const hi = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.ceil((v - o) / g.h) + pad));
  return [
    lo(min[0], g.x0, g.nx),
    hi(max[0], g.x0, g.nx),
    lo(min[1], g.y0, g.ny),
    hi(max[1], g.y0, g.ny),
    lo(min[2], g.z0, g.nz),
    hi(max[2], g.z0, g.nz),
  ];
}

export interface SampleOptions {
  /** Assumed Lipschitz bound of the field (safety factor of the culling). Default 1.5. */
  lipschitz?: number;
  /** Coarse block size in voxels. Default 4. */
  block?: number;
  /** Only this region is written (default: whole grid). */
  region?: Region;
}

/**
 * Samples `fn` on the grid into `out`. Values are exact wherever the field lies in [−bandIn, +bandOut]
 * (plus a safety margin); elsewhere they are trilinear interpolations of a coarse sampling (same sign, roughly the
 * same magnitude). Returns the number of exact evaluations (for profiling).
 */
export function sampleField(
  g: Grid,
  fn: (x: number, y: number, z: number) => number,
  out: Float32Array,
  bandIn: number,
  bandOut: number,
  opts: SampleOptions = {},
): number {
  const L = opts.lipschitz ?? 1.5;
  const B = Math.max(1, opts.block ?? 4);
  const [i0, i1, j0, j1, k0, k1] = opts.region ?? [0, g.nx - 1, 0, g.ny - 1, 0, g.nz - 1];
  const { nx, ny, h, x0, y0, z0 } = g;
  const sy = nx;
  const sz = nx * ny;
  // Coarse nodes: every B voxels from i0, plus the last voxel.
  const cnx = Math.ceil((i1 - i0) / B) + 1;
  const cny = Math.ceil((j1 - j0) / B) + 1;
  const cnz = Math.ceil((k1 - k0) / B) + 1;
  const ci = (c: number, lo: number, hi: number) => Math.min(lo + c * B, hi);
  const coarse = new Float32Array(cnx * cny * cnz);
  let evals = 0;
  for (let ck = 0; ck < cnz; ck++) {
    const z = z0 + ci(ck, k0, k1) * h;
    for (let cj = 0; cj < cny; cj++) {
      const y = y0 + ci(cj, j0, j1) * h;
      for (let cI = 0; cI < cnx; cI++) {
        coarse[cI + cnx * (cj + cny * ck)] = fn(x0 + ci(cI, i0, i1) * h, y, z);
      }
    }
  }
  evals += coarse.length;
  const cs = cnx;
  const css = cnx * cny;
  for (let ck = 0; ck < cnz - 1; ck++) {
    const kA = ci(ck, k0, k1);
    const kB = ci(ck + 1, k0, k1);
    const kEnd = ck === cnz - 2 ? kB : kB - 1;
    for (let cj = 0; cj < cny - 1; cj++) {
      const jA = ci(cj, j0, j1);
      const jB = ci(cj + 1, j0, j1);
      const jEnd = cj === cny - 2 ? jB : jB - 1;
      for (let cI = 0; cI < cnx - 1; cI++) {
        const iA = ci(cI, i0, i1);
        const iB = ci(cI + 1, i0, i1);
        const iEnd = cI === cnx - 2 ? iB : iB - 1;
        const c0 = cI + cs * cj + css * ck;
        const v000 = coarse[c0];
        const v100 = coarse[c0 + 1];
        const v010 = coarse[c0 + cs];
        const v110 = coarse[c0 + cs + 1];
        const v001 = coarse[c0 + css];
        const v101 = coarse[c0 + css + 1];
        const v011 = coarse[c0 + css + cs];
        const v111 = coarse[c0 + css + cs + 1];
        let mn = v000;
        let mx = v000;
        for (const v of [v100, v010, v110, v001, v101, v011, v111]) {
          if (v < mn) mn = v;
          if (v > mx) mx = v;
        }
        const ex = iB - iA;
        const ey = jB - jA;
        const ez = kB - kA;
        const R = 0.5 * L * h * Math.sqrt(ex * ex + ey * ey + ez * ez);
        const far = mn > bandOut + R || mx < -(bandIn + R);
        const inx = ex > 0 ? 1 / ex : 0;
        const iny = ey > 0 ? 1 / ey : 0;
        const inz = ez > 0 ? 1 / ez : 0;
        for (let k = kA; k <= kEnd; k++) {
          const z = z0 + k * h;
          const fz = (k - kA) * inz;
          for (let j = jA; j <= jEnd; j++) {
            const y = y0 + j * h;
            const fy = (j - jA) * iny;
            let idx = iA + sy * j + sz * k;
            if (far) {
              const a00 = v000 + (v010 - v000) * fy;
              const a10 = v100 + (v110 - v100) * fy;
              const a01 = v001 + (v011 - v001) * fy;
              const a11 = v101 + (v111 - v101) * fy;
              const b0 = a00 + (a01 - a00) * fz;
              const b1 = a10 + (a11 - a10) * fz;
              for (let i = iA; i <= iEnd; i++, idx++) out[idx] = b0 + (b1 - b0) * (i - iA) * inx;
            } else {
              for (let i = iA; i <= iEnd; i++, idx++) out[idx] = fn(x0 + i * h, y, z);
              evals += iEnd - iA + 1;
            }
          }
        }
      }
    }
  }
  return evals;
}

/**
 * Bounding box of the zero level set of a sampled field (the region where field < 0), with sub-voxel accuracy
 * from linear interpolation along grid edges. Returns null when the field has no negative voxel.
 */
export function boundsOfField(g: Grid, f: Float32Array): { min: [number, number, number]; max: [number, number, number] } | null {
  const { nx, ny, nz, h, x0, y0, z0 } = g;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const sy = nx;
  const sz = nx * ny;
  let any = false;
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      let idx = sy * j + sz * k;
      for (let i = 0; i < nx; i++, idx++) {
        const v = f[idx];
        if (v >= 0) continue;
        any = true;
        const x = x0 + i * h;
        const y = y0 + j * h;
        const z = z0 + k * h;
        // Extend towards positive neighbours by the interpolated crossing distance.
        let lo = x;
        let hi = x;
        if (i > 0 && f[idx - 1] >= 0) lo = x - (h * v) / (v - f[idx - 1]);
        if (i < nx - 1 && f[idx + 1] >= 0) hi = x + (h * v) / (v - f[idx + 1]);
        if (lo < min[0]) min[0] = lo;
        if (hi > max[0]) max[0] = hi;
        lo = y;
        hi = y;
        if (j > 0 && f[idx - sy] >= 0) lo = y - (h * v) / (v - f[idx - sy]);
        if (j < ny - 1 && f[idx + sy] >= 0) hi = y + (h * v) / (v - f[idx + sy]);
        if (lo < min[1]) min[1] = lo;
        if (hi > max[1]) max[1] = hi;
        lo = z;
        hi = z;
        if (k > 0 && f[idx - sz] >= 0) lo = z - (h * v) / (v - f[idx - sz]);
        if (k < nz - 1 && f[idx + sz] >= 0) hi = z + (h * v) / (v - f[idx + sz]);
        if (lo < min[2]) min[2] = lo;
        if (hi > max[2]) max[2] = hi;
      }
    }
  }
  return any ? { min, max } : null;
}

/**
 * Trilinearly interpolated central-difference gradient of a sampled field at (x, y, z), written to out[0..2].
 * Smooth (C0) across cells, which gives smooth shading.
 */
export function gradientAt(g: Grid, f: Float32Array, x: number, y: number, z: number, out: Float64Array): void {
  const { nx, ny, nz, h } = g;
  let fx = (x - g.x0) / h;
  let fy = (y - g.y0) / h;
  let fz = (z - g.z0) / h;
  fx = fx < 0 ? 0 : fx > nx - 1.001 ? nx - 1.001 : fx;
  fy = fy < 0 ? 0 : fy > ny - 1.001 ? ny - 1.001 : fy;
  fz = fz < 0 ? 0 : fz > nz - 1.001 ? nz - 1.001 : fz;
  const i = fx | 0;
  const j = fy | 0;
  const k = fz | 0;
  const tx = fx - i;
  const ty = fy - j;
  const tz = fz - k;
  const sy = nx;
  const sz = nx * ny;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  for (let c = 0; c < 8; c++) {
    const di = c & 1;
    const dj = (c >> 1) & 1;
    const dk = (c >> 2) & 1;
    const ii = i + di;
    const jj = j + dj;
    const kk = k + dk;
    const w = (di ? tx : 1 - tx) * (dj ? ty : 1 - ty) * (dk ? tz : 1 - tz);
    if (w === 0) continue;
    const idx = ii + sy * jj + sz * kk;
    const xm = ii > 0 ? f[idx - 1] : f[idx];
    const xp = ii < nx - 1 ? f[idx + 1] : f[idx];
    const ym = jj > 0 ? f[idx - sy] : f[idx];
    const yp = jj < ny - 1 ? f[idx + sy] : f[idx];
    const zm = kk > 0 ? f[idx - sz] : f[idx];
    const zp = kk < nz - 1 ? f[idx + sz] : f[idx];
    gx += w * (xp - xm) * (ii > 0 && ii < nx - 1 ? 0.5 : 1);
    gy += w * (yp - ym) * (jj > 0 && jj < ny - 1 ? 0.5 : 1);
    gz += w * (zp - zm) * (kk > 0 && kk < nz - 1 ? 0.5 : 1);
  }
  out[0] = gx / h;
  out[1] = gy / h;
  out[2] = gz / h;
}

/** Trilinear interpolation of a sampled field at (x, y, z) (clamped to the grid). */
export function sampleAt(g: Grid, f: Float32Array, x: number, y: number, z: number): number {
  const { nx, ny, nz, h } = g;
  let fx = (x - g.x0) / h;
  let fy = (y - g.y0) / h;
  let fz = (z - g.z0) / h;
  fx = fx < 0 ? 0 : fx > nx - 1.001 ? nx - 1.001 : fx;
  fy = fy < 0 ? 0 : fy > ny - 1.001 ? ny - 1.001 : fy;
  fz = fz < 0 ? 0 : fz > nz - 1.001 ? nz - 1.001 : fz;
  const i = fx | 0;
  const j = fy | 0;
  const k = fz | 0;
  const tx = fx - i;
  const ty = fy - j;
  const tz = fz - k;
  const sy = nx;
  const sz = nx * ny;
  const idx = i + sy * j + sz * k;
  const c00 = f[idx] + (f[idx + 1] - f[idx]) * tx;
  const c10 = f[idx + sy] + (f[idx + sy + 1] - f[idx + sy]) * tx;
  const c01 = f[idx + sz] + (f[idx + sz + 1] - f[idx + sz]) * tx;
  const c11 = f[idx + sz + sy] + (f[idx + sz + sy + 1] - f[idx + sz + sy]) * tx;
  const c0 = c00 + (c10 - c00) * ty;
  const c1 = c01 + (c11 - c01) * ty;
  return c0 + (c1 - c0) * tz;
}
