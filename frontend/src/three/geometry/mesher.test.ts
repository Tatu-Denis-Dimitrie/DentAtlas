import { describe, expect, it } from 'vitest';
import { makeGrid, gridSize, sampleField } from './grid';
import { countNonManifoldEdges, extractSurface, meshArea, meshVolume, triangleCount } from './surfaceNets';

describe('surface nets mesher', () => {
  it('meshes a sphere watertight with the right area and volume', () => {
    const r = 4;
    for (const h of [0.5, 0.3, 0.17]) {
      const g = makeGrid([-r, -r, -r], [r, r, r], h, 2);
      const f = new Float32Array(gridSize(g));
      const t0 = performance.now();
      const evals = sampleField(g, (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r, f, 3 * h, 3 * h);
      const mesh = extractSurface(g, f);
      const ms = performance.now() - t0;
      const area = meshArea(mesh);
      const vol = meshVolume(mesh);
      const bad = countNonManifoldEdges(mesh);
      console.log(
        `[sphere h=${h}] tris=${triangleCount(mesh)} evals=${evals}/${gridSize(g)} area=${area.toFixed(2)} ` +
          `(exact ${(4 * Math.PI * r * r).toFixed(2)}) vol=${vol.toFixed(2)} (exact ${((4 / 3) * Math.PI * r ** 3).toFixed(2)}) ${ms.toFixed(1)} ms`,
      );
      expect(bad).toBe(0);
      expect(Math.abs(area / (4 * Math.PI * r * r) - 1)).toBeLessThan(0.04);
      expect(vol).toBeGreaterThan(0);
      expect(Math.abs(vol / ((4 / 3) * Math.PI * r ** 3) - 1)).toBeLessThan(0.04);
      // normals point outwards
      let dots = 0;
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const x = mesh.positions[i];
        const y = mesh.positions[i + 1];
        const z = mesh.positions[i + 2];
        const l = Math.hypot(x, y, z);
        dots += (x * mesh.normals[i] + y * mesh.normals[i + 1] + z * mesh.normals[i + 2]) / l;
      }
      expect(dots / (mesh.positions.length / 3)).toBeGreaterThan(0.99);
    }
  });

  it('stays manifold on thin shells and touching shapes', () => {
    const h = 0.25;
    const g = makeGrid([-5, -5, -5], [5, 5, 5], h, 2);
    const f = new Float32Array(gridSize(g));
    // Thin spherical shell (0.3 mm ≈ 1.2 voxels) + two nearly touching spheres + a thin plate: stress ambiguous faces.
    sampleField(
      g,
      (x, y, z) => {
        const d = Math.sqrt(x * x + y * y + z * z);
        const shell = Math.abs(d - 3.5) - 0.15;
        const s1 = Math.hypot(x - 1.05, y, z) - 1;
        const s2 = Math.hypot(x + 1.05, y, z) - 1;
        const plate = Math.max(Math.abs(y + 0.3 * x - 0.2 * z) - 0.12, Math.hypot(x, z) - 4.4);
        return Math.min(shell, s1, s2, plate);
      },
      f,
      10,
      10,
    );
    const mesh = extractSurface(g, f);
    expect(triangleCount(mesh)).toBeGreaterThan(1000);
    expect(countNonManifoldEdges(mesh)).toBe(0);
  });
});
