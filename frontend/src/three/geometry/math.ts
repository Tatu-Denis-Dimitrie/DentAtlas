/**
 * Small scalar helpers shared by the SDF modules. Pure functions, no allocations (hot paths).
 */

/** Clamps `v` to [lo, hi]. */
export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Linear interpolation. */
export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Hermite smoothstep between edges e0 and e1 (handles e0 > e1). */
export function smoothstep(e0: number, e1: number, x: number): number {
  let t = (x - e0) / (e1 - e0);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

/** Polynomial smooth minimum (C1). `k` is the blend radius in mm; k <= 0 gives min(). */
export function smin(a: number, b: number, k: number): number {
  if (k <= 0) return a < b ? a : b;
  const d = a - b;
  const h = k - (d < 0 ? -d : d);
  if (h <= 0) return a < b ? a : b;
  const hk = h / k;
  return (a < b ? a : b) - hk * hk * k * 0.25;
}

/** Polynomial smooth maximum (C1). */
export function smax(a: number, b: number, k: number): number {
  if (k <= 0) return a > b ? a : b;
  const d = a - b;
  const h = k - (d < 0 ? -d : d);
  if (h <= 0) return a > b ? a : b;
  const hk = h / k;
  return (a > b ? a : b) + hk * hk * k * 0.25;
}

/**
 * Blend weight of `a` in smin(a, b, k): d smin / d a. (1 - weight) is the weight of b.
 * Used to propagate analytic gradients through smooth unions.
 */
export function sminWeight(a: number, b: number, k: number): number {
  if (k <= 0) return a < b ? 1 : 0;
  const h = 0.5 + (0.5 * (b - a)) / k;
  return h < 0 ? 0 : h > 1 ? 1 : h;
}

/** Blend weight of `a` in smax(a, b, k): d smax / d a. */
export function smaxWeight(a: number, b: number, k: number): number {
  if (k <= 0) return a > b ? 1 : 0;
  const h = 0.5 + (0.5 * (a - b)) / k;
  return h < 0 ? 0 : h > 1 ? 1 : h;
}

/** Smooth bump: 1 at t = 0, 0 for |t| >= 1, C1 ((1 - t²)²). */
export function bump(t: number): number {
  const q = 1 - t * t;
  return q <= 0 ? 0 : q * q;
}

/** A tiny deterministic PRNG (mulberry32) for reproducible procedural detail. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 32-bit FNV-1a hash of a string (cache keys). */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
