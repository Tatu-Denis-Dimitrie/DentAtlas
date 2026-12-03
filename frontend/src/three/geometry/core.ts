/**
 * Pure orchestration of the geometry engine (no DOM, no three.js): used by the worker and by the tests.
 */
import { getModel } from './model';
import { gridSize, makeGrid, sampleField } from './grid';
import { extractSurface } from './surfaceNets';
import { toothField } from './shapes';
import type { Box3Like, MeshData, ToothLandmarks, ToothShapeInput, ToothSurfaceResult } from './types';

/** Default voxel sizes (mm). */
export const SURFACE_RESOLUTION = 0.36;
export const LAYERED_RESOLUTION = 0.22;

/** Axis-aligned bounds of a mesh (or of a fallback box when empty). */
export function meshBounds(mesh: MeshData, fallback: Box3Like): Box3Like {
  const p = mesh.positions;
  if (p.length === 0) return fallback;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      const v = p[i + a];
      if (v < min[a]) min[a] = v;
      if (v > max[a]) max[a] = v;
    }
  }
  return { min, max };
}

/** Landmarks of a tooth from its outer surface mesh. */
export function landmarksOf(input: ToothShapeInput, mesh: MeshData): ToothLandmarks {
  const m = getModel(input);
  const bounds = meshBounds(mesh, { min: [...m.bmin], max: [...m.bmax] });
  return { cejY: 0, crownTipY: bounds.max[1], apexY: bounds.min[1], boneCrestY: m.boneCrestY, bounds };
}

/** Outer surface of the whole tooth (enamel + cementum). */
export function computeSurface(input: ToothShapeInput, resolution = SURFACE_RESOLUTION): ToothSurfaceResult {
  const m = getModel(input);
  const h = Math.max(0.12, resolution);
  const g = makeGrid(m.bmin, m.bmax, h, 2);
  const f = new Float32Array(gridSize(g));
  sampleField(g, (x, y, z) => toothField(m, x, y, z), f, 2 * h, 2 * h);
  const mesh = extractSurface(g, f);
  return { ...landmarksOf(input, mesh), mesh };
}
