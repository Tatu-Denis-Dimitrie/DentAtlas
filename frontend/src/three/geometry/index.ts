/**
 * Public API of the procedural tooth geometry engine (docs/SPEC.md §6.2) — the only module other code imports.
 *
 * Heavy work (SDF sampling + meshing) runs in a pool of 2 Web Workers with transferable buffers. Outer surfaces are
 * cached on the main thread per (shape, resolution); layered and section requests for one shape always go to the same
 * worker, whose base-field cache makes re-cuts fast. Without Worker support (tests, old browsers) everything runs on
 * the main thread.
 */
import type { Tooth } from '../../types';
import { runJob, type JobKind } from './jobs';
import type { LayeredOptions } from './layered';
import { hashString } from './math';
import type { SectionOptions } from './section';
import type { LayeredToothResult, SectionSample, ToothShapeInput, ToothSurfaceResult } from './types';

export type {
  Box3Like,
  CutPlane,
  LayeredToothResult,
  MeshData,
  Polyline,
  SectionClass,
  SectionSample,
  SolidLayerKey,
  ToothLandmarks,
  ToothShapeInput,
  ToothSurfaceResult,
} from './types';
export { SECTION_CLASSES } from './types';
export { cutPlaneFor } from './planes';

/** Builds the engine input of an API tooth. Mirror-image teeth (left/right) share the same cache key. */
export function toShapeInput(tooth: Tooth): ToothShapeInput {
  return {
    key: `${tooth.dentition}-${tooth.jaw}-${tooth.kind}`,
    dentition: tooth.dentition,
    jaw: tooth.jaw,
    type: tooth.type,
    kind: tooth.kind,
    dimensions: { ...tooth.dimensions },
    rootCount: tooth.roots.count,
    cuspCount: tooth.cusps.count,
  };
}

// ------------------------------------------------------------------------------------------------ worker pool

interface Pending {
  kind: JobKind;
  input: ToothShapeInput;
  opts: unknown;
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
}

const POOL_SIZE = 2;
let workers: Worker[] | null = null;
let workersBroken = false;
let nextId = 1;
let roundRobin = 0;
const pending = new Map<number, Pending>();

function local<T>(kind: JobKind, input: ToothShapeInput, opts: unknown): Promise<T> {
  // Yield first so callers never block synchronously inside a React render / effect.
  return new Promise<T>((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(runJob(kind, input, opts, false) as T);
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    }, 0);
  });
}

function breakPool(): void {
  workersBroken = true;
  workers?.forEach((w) => w.terminate());
  workers = null;
  // Re-run whatever was in flight on the main thread.
  const jobs = [...pending.values()];
  pending.clear();
  for (const j of jobs) local(j.kind, j.input, j.opts).then(j.resolve, j.reject);
}

function pool(): Worker[] | null {
  if (workersBroken || typeof Worker === 'undefined') return null;
  if (!workers) {
    try {
      workers = Array.from({ length: POOL_SIZE }, () => {
        const w = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module', name: 'dental-geometry' });
        w.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
          const job = pending.get(e.data.id);
          if (!job) return;
          pending.delete(e.data.id);
          if (e.data.ok) job.resolve(e.data.result);
          else job.reject(new Error(e.data.error ?? 'Eroare la generarea geometriei'));
        };
        w.onerror = (ev) => {
          ev.preventDefault();
          breakPool();
        };
        return w;
      });
    } catch {
      workersBroken = true;
      workers = null;
    }
  }
  return workers;
}

function run<T>(kind: JobKind, input: ToothShapeInput, opts: unknown, route?: number): Promise<T> {
  const ws = pool();
  if (!ws) return local<T>(kind, input, opts);
  return new Promise<T>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { kind, input, opts, resolve: resolve as (v: unknown) => void, reject });
    const w = ws[(route ?? roundRobin++) % ws.length];
    w.postMessage({ id, kind, input, opts });
  });
}

const routeOf = (input: ToothShapeInput) => hashString(input.key) % POOL_SIZE;

// ------------------------------------------------------------------------------------------------ public API

const surfaceCache = new Map<string, Promise<ToothSurfaceResult>>();

/**
 * Outer surface of the whole tooth (enamel + cementum) — for the arch scene. Cached per key + resolution; the
 * returned buffers are shared between callers: treat them as immutable.
 */
export function meshToothSurface(input: ToothShapeInput, opts?: { resolution?: number }): Promise<ToothSurfaceResult> {
  const id = `${input.key}|${opts?.resolution ?? 'd'}`;
  let p = surfaceCache.get(id);
  if (!p) {
    p = run<ToothSurfaceResult>('surface', input, opts ?? {});
    p.catch(() => surfaceCache.delete(id));
    surfaceCache.set(id, p);
  }
  return p;
}

/** Layered model for the detail viewer (closed solids, capped by the cut plane when given). */
export function meshLayeredTooth(input: ToothShapeInput, opts?: LayeredOptions): Promise<LayeredToothResult> {
  return run<LayeredToothResult>('layered', input, opts ?? {}, routeOf(input));
}

/** Pixel-classified 2D section for the ToothSection2D illustration. */
export function sampleSection(input: ToothShapeInput, opts: SectionOptions): Promise<SectionSample> {
  return run<SectionSample>('section', input, opts, routeOf(input));
}
