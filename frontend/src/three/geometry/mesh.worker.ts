/// <reference lib="webworker" />
/**
 * Geometry worker: runs the SDF engine off the main thread. Messages: { id, kind, input, opts } → { id, ok, result | error }.
 * Mesh / image buffers created for the reply are transferred (zero-copy); cached data is copied.
 */
import { runJob, transferablesOf, type JobKind } from './jobs';
import type { ToothShapeInput } from './types';

interface JobMessage {
  id: number;
  kind: JobKind;
  input: ToothShapeInput;
  opts: unknown;
}

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (e: MessageEvent<JobMessage>) => {
  const { id, kind, input, opts } = e.data;
  try {
    const result = runJob(kind, input, opts, true);
    ctx.postMessage({ id, ok: true, result }, transferablesOf(kind, result));
  } catch (err) {
    ctx.postMessage({ id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
