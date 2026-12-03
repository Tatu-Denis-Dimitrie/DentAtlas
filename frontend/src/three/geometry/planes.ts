/**
 * Section planes. Buccolingual sections are planes x = const (normal +X, the mesial part is removed); mesiodistal
 * sections are planes z = const (normal +Z, the buccal part is removed). The "most informative" offset goes through
 * the main root canals.
 */
import type { ToothModel } from './builder';
import { getModel } from './model';
import type { CutPlane, ToothShapeInput } from './types';

/** Mean of one coordinate over the middle part of a canal centre line. */
function canalMean(line: Float64Array, axis: 0 | 2): number {
  const n = line.length / 3;
  let s = 0;
  let c = 0;
  for (let i = Math.floor(n * 0.2); i < Math.ceil(n * 0.85); i++) {
    s += line[i * 3 + axis];
    c++;
  }
  return c ? s / c : 0;
}

/** x of the most informative buccolingual plane. */
export function informativeX(m: ToothModel): number {
  const lines = m.canalLines;
  if (lines.length === 0) return 0;
  if (m.input.type === 'molar' && lines.length >= 3) {
    // Upper molars: through the mesio-buccal and the palatal canal.
    const byZ = [...lines].sort((a, b) => canalMean(b, 2) - canalMean(a, 2));
    const palatal = byZ[byZ.length - 1];
    const buccal = byZ.slice(0, -1).sort((a, b) => canalMean(b, 0) - canalMean(a, 0))[0];
    return (canalMean(buccal, 0) + canalMean(palatal, 0)) / 2;
  }
  if (m.input.type === 'molar' && lines.length === 2) {
    // Lower molars: through the mesial root (two canals in a buccolingual plane).
    return Math.max(...lines.map((l) => canalMean(l, 0)));
  }
  return lines.reduce((s, l) => s + canalMean(l, 0), 0) / lines.length;
}

/** z of the most informative mesiodistal plane. */
export function informativeZ(m: ToothModel): number {
  const lines = m.canalLines;
  if (lines.length === 0) return 0;
  if (m.input.jaw === 'upper' && lines.length >= 3) {
    // Upper molars: through the two buccal roots.
    const byZ = [...lines].sort((a, b) => canalMean(b, 2) - canalMean(a, 2));
    return (canalMean(byZ[0], 2) + canalMean(byZ[1], 2)) / 2;
  }
  return lines.reduce((s, l) => s + canalMean(l, 2), 0) / lines.length;
}

/** The plane chosen by `sampleSection` with plane = 'auto'. */
export function autoPlane(m: ToothModel): { plane: 'buccolingual' | 'mesiodistal'; offset: number } {
  if (m.input.type === 'molar' && m.input.jaw === 'lower') return { plane: 'mesiodistal', offset: informativeZ(m) };
  return { plane: 'buccolingual', offset: informativeX(m) };
}

/**
 * Cut plane for the viewer: offset01 ∈ [−1, 1] sweeps the tooth extent along the plane normal,
 * 0 = the most informative plane (through the main canals).
 */
export function cutPlaneFor(mode: 'buccolingual' | 'mesiodistal', offset01: number, input: ToothShapeInput): CutPlane {
  const m = getModel(input);
  const axis = mode === 'buccolingual' ? 0 : 2;
  const c = axis === 0 ? informativeX(m) : informativeZ(m);
  const lo = m.bmin[axis] + 0.8;
  const hi = m.bmax[axis] - 0.8;
  const o = Math.max(-1, Math.min(1, Number.isFinite(offset01) ? offset01 : 0));
  const offset = o >= 0 ? c + o * Math.max(0, hi - c) : c + o * Math.max(0, c - lo);
  return { normal: axis === 0 ? [1, 0, 0] : [0, 0, 1], offset };
}
