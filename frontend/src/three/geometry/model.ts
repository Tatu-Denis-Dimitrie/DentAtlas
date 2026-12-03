/**
 * Compiled tooth models, cached per shape key (mirror-image teeth share one model).
 */
import { describeTooth } from './anatomy';
import { ModelBuilder, type ToothModel } from './builder';
import type { ToothShapeInput } from './types';

const cache = new Map<string, ToothModel>();

/** The compiled SDF model of a tooth shape (built once per key, then cached). */
export function getModel(input: ToothShapeInput): ToothModel {
  let m = cache.get(input.key);
  if (!m) {
    const b = new ModelBuilder(input);
    describeTooth(b);
    m = b.build();
    cache.set(input.key, m);
  }
  return m;
}
