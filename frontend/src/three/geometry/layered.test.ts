import { describe, expect, it } from 'vitest';
import { cutPlaneFor } from './planes';
import { computeLayered } from './layered';
import { computeSection } from './section';
import { countNonManifoldEdges, triangleCount } from './surfaceNets';
import { SECTION_CLASSES, type SolidLayerKey } from './types';
import { shapeByKey } from './testShapes';

const KEYS = [
  'permanent-upper-central-incisor',
  'permanent-upper-canine',
  'permanent-upper-first-premolar',
  'permanent-upper-first-molar',
  'permanent-lower-first-molar',
  'primary-lower-second-molar',
];
const ALL_SOLIDS: SolidLayerKey[] = ['gingiva', 'bone', 'pdl', 'cementum', 'enamel', 'dentin', 'pulp'];

describe('layered tooth model', () => {
  it.each(KEYS)('%s: all solids, closed, cut respected', (key) => {
    const input = shapeByKey(key)!;
    const t0 = performance.now();
    const full = computeLayered(input, { includeSupport: true });
    const t1 = performance.now();
    const cut = cutPlaneFor('buccolingual', 0, input);
    const cutRes = computeLayered(input, { includeSupport: true, cut });
    const t2 = performance.now();
    const tris = Object.fromEntries(Object.entries(full.solids).map(([k, m]) => [k, triangleCount(m!)]));
    console.log(`[layered ${key}] first ${(t1 - t0).toFixed(0)} ms, re-cut ${(t2 - t1).toFixed(0)} ms, tris ${JSON.stringify(tris)}`);

    for (const k of ALL_SOLIDS) {
      expect(full.solids[k], `${k} present`).toBeDefined();
      expect(countNonManifoldEdges(full.solids[k]!), `${k} closed`).toBe(0);
      expect(cutRes.solids[k], `${k} present when cut`).toBeDefined();
      expect(countNonManifoldEdges(cutRes.solids[k]!), `${k} closed when cut`).toBe(0);
    }
    // No vertex beyond the plane (+ one voxel).
    for (const m of Object.values(cutRes.solids)) {
      const p = m!.positions;
      let maxD = -Infinity;
      for (let i = 0; i < p.length; i += 3) maxD = Math.max(maxD, p[i] * cut.normal[0] + p[i + 2] * cut.normal[2] - cut.offset);
      expect(maxD).toBeLessThan(0.25);
    }
    expect(full.nerves.length).toBeGreaterThan(1);
    expect(full.arteries.length).toBeGreaterThan(1);
    expect(full.veins.length).toBeGreaterThan(1);
    expect(cutRes.anchors.enamel).toBeDefined();
    expect(cutRes.anchors.pulp).toBeDefined();

    const tooth = computeLayered(input, { includeSupport: false });
    expect(Object.keys(tooth.solids).sort()).toEqual(['cementum', 'dentin', 'enamel', 'pulp']);
  });
});

describe('2D section', () => {
  it.each(KEYS)('%s: contains the main classes with anchors inside them', (key) => {
    const input = shapeByKey(key)!;
    const t0 = performance.now();
    const s = computeSection(input, { width: 600, height: 800 });
    const ms = performance.now() - t0;
    const present = new Set<string>();
    for (const l of s.labels) present.add(SECTION_CLASSES[l]);
    console.log(`[section ${key}] ${ms.toFixed(0)} ms, plane ${s.plane}, ${s.mmPerPx.toFixed(3)} mm/px, classes ${[...present].join(',')}`);
    for (const c of ['enamel', 'dentin', 'pulp', 'cementum', 'nerve', 'bone', 'pdl', 'gingiva'] as const) {
      expect(present.has(c), c).toBe(true);
      const a = s.anchors[c]!;
      expect(SECTION_CLASSES[s.labels[a[0] + a[1] * s.width]]).toBe(c);
    }
  });
});
