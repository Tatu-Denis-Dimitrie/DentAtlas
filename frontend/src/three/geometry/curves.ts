/**
 * 1D profile curves: monotone cubic (Fritsch–Carlson) interpolation through control points, so profiles never
 * overshoot (no bumps between control points), plus flat extrapolation outside the control range.
 */

/** A control point [t, value]. */
export type CtrlPoint = readonly [number, number];

/** Returns f(t) interpolating the points (sorted by t) with a monotone C1 cubic. */
export function monotoneCubic(points: readonly CtrlPoint[]): (t: number) => number {
  const n = points.length;
  if (n === 0) return () => 0;
  if (n === 1) {
    const v = points[0][1];
    return () => v;
  }
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const d: number[] = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / Math.max(1e-9, xs[i + 1] - xs[i]);
  const m: number[] = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[i] = tau * a * d[i];
      m[i + 1] = tau * b * d[i];
    }
  }
  return (t: number) => {
    if (t <= xs[0]) return ys[0];
    if (t >= xs[n - 1]) return ys[n - 1];
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= t) lo = mid;
      else hi = mid;
    }
    const h = xs[hi] - xs[lo];
    const s = (t - xs[lo]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    return (
      (2 * s3 - 3 * s2 + 1) * ys[lo] +
      (s3 - 2 * s2 + s) * h * m[lo] +
      (-2 * s3 + 3 * s2) * ys[hi] +
      (s3 - s2) * h * m[hi]
    );
  };
}

/**
 * A set of channels sampled on a uniform grid over [t0, t1] with their derivatives, interleaved for cache-friendly
 * lookups: for sample i, channel c: value at data[(i * channels + c) * 2], derivative at +1.
 */
export interface Lut {
  t0: number;
  inv: number;
  n: number;
  channels: number;
  data: Float32Array;
}

/** Samples the channel functions on `n` points over [t0, t1] (derivatives by central differences). */
export function buildLut(fns: readonly ((t: number) => number)[], t0: number, t1: number, n: number): Lut {
  const channels = fns.length;
  const data = new Float32Array(n * channels * 2);
  const step = (t1 - t0) / (n - 1);
  const eps = step * 0.5;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * step;
    for (let c = 0; c < channels; c++) {
      const f = fns[c];
      data[(i * channels + c) * 2] = f(t);
      data[(i * channels + c) * 2 + 1] = (f(t + eps) - f(t - eps)) / (2 * eps);
    }
  }
  return { t0, inv: 1 / step, n, channels, data };
}

/**
 * Evaluates every channel of the LUT at t into `out` (values at out[2c], derivatives at out[2c+1]).
 * Clamped at both ends.
 */
export function evalLut(lut: Lut, t: number, out: Float64Array): void {
  let x = (t - lut.t0) * lut.inv;
  const n1 = lut.n - 1;
  if (x < 0) x = 0;
  else if (x > n1) x = n1;
  let i = x | 0;
  if (i >= n1) i = n1 - 1;
  const f = x - i;
  const g = 1 - f;
  const ch2 = lut.channels * 2;
  const d = lut.data;
  const a = i * ch2;
  const b = a + ch2;
  for (let k = 0; k < ch2; k++) out[k] = d[a + k] * g + d[b + k] * f;
}
