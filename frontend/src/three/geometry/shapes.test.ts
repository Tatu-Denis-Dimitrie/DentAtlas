import { describe, expect, it } from 'vitest';
import { computeSurface } from './core';
import { getModel } from './model';
import { countNonManifoldEdges, triangleCount } from './surfaceNets';
import { ALL_SHAPES } from './testShapes';

describe('tooth surfaces (all 26 shapes)', () => {
  it.each(ALL_SHAPES.map((s) => [s.key, s] as const))('%s is watertight with sane landmarks', (_key, input) => {
    getModel(input); // compile outside the timing
    const t0 = performance.now();
    const res = computeSurface(input);
    const ms = performance.now() - t0;
    const d = input.dimensions;
    const tris = triangleCount(res.mesh);
    const size = res.bounds.max.map((v, i) => v - res.bounds.min[i]);
    console.log(
      `[surface ${input.key}] ${ms.toFixed(0)} ms, ${tris} tris, tip ${res.crownTipY.toFixed(2)} (H ${d.crownHeight}), ` +
        `apex ${res.apexY.toFixed(2)} (L ${d.rootLength}), MD ${size[0].toFixed(2)}/${d.mesiodistal}, BL ${size[2].toFixed(2)}/${d.buccolingual}`,
    );
    expect(tris).toBeGreaterThan(500);
    expect(countNonManifoldEdges(res.mesh)).toBe(0);
    expect(Math.abs(res.crownTipY - d.crownHeight)).toBeLessThan(1.5);
    expect(Math.abs(res.apexY + d.rootLength)).toBeLessThan(1.5);
    expect(Math.abs(size[0] - d.mesiodistal)).toBeLessThan(2.2);
    expect(Math.abs(size[2] - d.buccolingual)).toBeLessThan(2.2);
  });
});
