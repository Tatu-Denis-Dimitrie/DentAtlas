/**
 * The three engine jobs, shared by the worker and the main-thread fallback.
 */
import { computeSurface } from './core';
import { computeLayered, type LayeredOptions } from './layered';
import { computeSection, type SectionOptions } from './section';
import type { LayeredToothResult, MeshData, Polyline, SectionSample, ToothShapeInput, ToothSurfaceResult } from './types';

export type JobKind = 'surface' | 'layered' | 'section';

const copyLines = (ls: Polyline[]): Polyline[] => ls.map((l) => ({ points: new Float32Array(l.points), radius: l.radius }));

/**
 * Runs a job. With `detach` the result owns all of its buffers (polylines are copied out of the worker cache), so
 * they can be transferred.
 */
export function runJob(kind: JobKind, input: ToothShapeInput, opts: unknown, detach: boolean): ToothSurfaceResult | LayeredToothResult | SectionSample {
  switch (kind) {
    case 'surface':
      return computeSurface(input, (opts as { resolution?: number } | undefined)?.resolution);
    case 'layered': {
      const r = computeLayered(input, (opts ?? {}) as LayeredOptions);
      return detach ? { ...r, nerves: copyLines(r.nerves), arteries: copyLines(r.arteries), veins: copyLines(r.veins) } : r;
    }
    case 'section':
      return computeSection(input, opts as SectionOptions);
  }
}

const meshBuffers = (m: MeshData): ArrayBuffer[] => [m.positions.buffer, m.normals.buffer, m.indices.buffer] as ArrayBuffer[];

/** Buffers of a (detached) job result that can be transferred to the main thread. */
export function transferablesOf(kind: JobKind, result: unknown): Transferable[] {
  if (kind === 'surface') return meshBuffers((result as ToothSurfaceResult).mesh);
  if (kind === 'section') {
    const s = result as SectionSample;
    return [s.labels.buffer, s.depth.buffer] as ArrayBuffer[];
  }
  const l = result as LayeredToothResult;
  const out: ArrayBuffer[] = [];
  for (const m of Object.values(l.solids)) if (m) out.push(...meshBuffers(m));
  for (const p of [...l.nerves, ...l.arteries, ...l.veins]) out.push(p.points.buffer as ArrayBuffer);
  return out;
}
