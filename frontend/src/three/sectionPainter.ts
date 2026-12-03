/**
 * Paints a SectionSample into RGBA pixels: palette colour per class, subtle procedural textures (enamel growth lines,
 * dentinal tubules, cementum lamellae, PDL fibres, trabecular bone, pulp cells), soft inner shading and fine contours.
 * The base image is computed once per sample; highlighting / hiding layers is a cheap second pass.
 */
import type { LayerKey } from '../types';
import { SECTION_CLASSES, type SectionClass, type SectionSample } from './geometry';
import { ARTERY_COLOR, LAYER_COLORS, VEIN_COLOR } from './palette';

export const CLASS_LAYER: Record<Exclude<SectionClass, 'background'>, LayerKey> = {
  gingiva: 'gingiva',
  bone: 'bone',
  pdl: 'pdl',
  cementum: 'cementum',
  enamel: 'enamel',
  dentin: 'dentin',
  pulp: 'pulp',
  artery: 'vessels',
  vein: 'vessels',
  nerve: 'nerves',
};

const CLASS_HEX: Record<Exclude<SectionClass, 'background'>, string> = {
  gingiva: LAYER_COLORS.gingiva,
  bone: '#d9c9a8',
  pdl: LAYER_COLORS.pdl,
  cementum: LAYER_COLORS.cementum,
  enamel: '#f7f3ea',
  dentin: LAYER_COLORS.dentin,
  pulp: LAYER_COLORS.pulp,
  artery: ARTERY_COLOR,
  vein: VEIN_COLOR,
  nerve: LAYER_COLORS.nerves,
};

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Smooth value noise in [0, 1]. */
function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Base RGBA image of a section (straight alpha; background transparent). */
export function paintBase(s: SectionSample): Uint8ClampedArray {
  const { width: W, height: H, labels, depth, mmPerPx } = s;
  const out = new Uint8ClampedArray(W * H * 4);
  const pal = SECTION_CLASSES.map((c) => (c === 'background' ? [0, 0, 0] : rgb(CLASS_HEX[c])));
  const idx = Object.fromEntries(SECTION_CLASSES.map((c, i) => [c, i])) as Record<SectionClass, number>;
  const px1 = mmPerPx * 1.05;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = x + y * W;
      const c = labels[i];
      if (c === idx.background) continue;
      const d = depth[i];
      const xm = x * mmPerPx;
      const ym = y * mmPerPx;
      let k = 0.86 + 0.14 * Math.min(1, d / 0.55); // soft inner shading
      switch (c) {
        case idx.enamel: {
          // Growth lines (striae of Retzius) parallel to the surface + faint prisms.
          k *= 0.975 + 0.025 * Math.sin(d * 38) + 0.012 * (noise(xm * 9, ym * 2.5) - 0.5);
          break;
        }
        case idx.dentin: {
          // Tubules run from the pulp outwards: stripes across the depth gradient.
          const l = depth[Math.max(0, i - 1)];
          const r = depth[Math.min(W * H - 1, i + 1)];
          const u = depth[Math.max(0, i - W)];
          const dn = depth[Math.min(W * H - 1, i + W)];
          const gx = r - l;
          const gy = dn - u;
          const gl = Math.hypot(gx, gy) || 1;
          const along = (x * -gy + y * gx) / gl; // coordinate perpendicular to the gradient
          k *= 0.955 + 0.045 * Math.sin(along * mmPerPx * 26 + noise(xm * 3, ym * 3) * 2.2);
          break;
        }
        case idx.cementum:
          k *= 0.94 + 0.06 * Math.sin(d * 70);
          break;
        case idx.pdl:
          k *= 0.92 + 0.08 * Math.sin((xm + ym) * 30 + noise(xm * 6, ym * 6) * 3);
          break;
        case idx.bone: {
          const n = noise(xm * 1.6, ym * 1.6) * 0.6 + noise(xm * 4.2, ym * 4.2) * 0.4;
          const trab = Math.abs(n - 0.5) < 0.07 ? 0.86 : 1;
          const cortex = d < 0.45 ? 1.05 : 1; // denser cortical rim
          k *= (0.9 + 0.12 * n) * trab * cortex;
          break;
        }
        case idx.pulp:
          k *= hash(x, y) > 0.93 ? 0.86 : 0.98 + 0.03 * noise(xm * 7, ym * 7);
          break;
        case idx.gingiva:
          k *= 0.94 + 0.08 * Math.min(1, d / 0.8);
          break;
        default:
          k *= 0.9 + 0.15 * Math.min(1, d / (mmPerPx * 3));
      }
      // Fine contour on region boundaries.
      if (d <= px1) k *= 0.66;
      const p = pal[c];
      const o = i * 4;
      out[o] = p[0] * k;
      out[o + 1] = p[1] * k;
      out[o + 2] = p[2] * k;
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * Final image: hidden layers removed, non-highlighted layers dimmed when a highlight is set.
 * Writes into `target` (ImageData.data).
 */
export function composite(
  s: SectionSample,
  base: Uint8ClampedArray,
  target: Uint8ClampedArray,
  visible: Record<LayerKey, boolean>,
  highlight: LayerKey | null,
): void {
  const layerOfClass = SECTION_CLASSES.map((c) => (c === 'background' ? null : CLASS_LAYER[c]));
  const n = s.width * s.height;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const layer = layerOfClass[s.labels[i]];
    if (!layer || !visible[layer]) {
      target[o + 3] = 0;
      continue;
    }
    let r = base[o];
    let g = base[o + 1];
    let b = base[o + 2];
    let a = 255;
    if (highlight && layer !== highlight) {
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      r = (r * 0.35 + lum * 0.65) * 0.42;
      g = (g * 0.35 + lum * 0.65) * 0.45;
      b = (b * 0.35 + lum * 0.65) * 0.55;
      a = 235;
    } else if (highlight) {
      r = Math.min(255, r * 1.06 + 6);
      g = Math.min(255, g * 1.06 + 6);
      b = Math.min(255, b * 1.06 + 6);
    }
    target[o] = r;
    target[o + 1] = g;
    target[o + 2] = b;
    target[o + 3] = a;
  }
}
