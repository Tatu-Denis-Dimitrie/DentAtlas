/**
 * Anatomical descriptions of the 26 tooth shapes (16 permanent kind × jaw + 10 primary), written against the
 * ModelBuilder. Every length is derived from the input dimensions (Wheeler-style averages), so the same description
 * adapts to the data; the numbers here are proportions, positions and inclinations taken from dental anatomy atlases.
 *
 * Normalised coordinates used by cusps/ridges/grooves: x in units of MD/2 (+ mesial), z in units of BL/2
 * (+ buccal), h in units of the crown height. Profiles use u = y / crownHeight.
 */
import type { ModelBuilder, RootSpec } from './builder';

/** Fills the builder with the anatomy of `b.input`. */
export function describeTooth(b: ModelBuilder): void {
  const { dentition, jaw, kind } = b.input;
  const upper = jaw === 'upper';
  if (dentition === 'primary') {
    switch (kind) {
      case 'central-incisor':
      case 'lateral-incisor':
        return primaryIncisor(b, upper, kind === 'lateral-incisor');
      case 'canine':
        return primaryCanine(b, upper);
      case 'first-molar':
        return upper ? primaryUpperFirstMolar(b) : primaryLowerFirstMolar(b);
      default:
        return upper ? upperMolar(b, 'primary-second') : lowerMolar(b, 'primary-second');
    }
  }
  switch (kind) {
    case 'central-incisor':
      return upper ? upperIncisor(b, false) : lowerIncisor(b, false);
    case 'lateral-incisor':
      return upper ? upperIncisor(b, true) : lowerIncisor(b, true);
    case 'canine':
      return upper ? upperCanine(b) : lowerCanine(b);
    case 'first-premolar':
      return upper ? upperPremolar(b, true) : lowerFirstPremolar(b);
    case 'second-premolar':
      return upper ? upperPremolar(b, false) : lowerSecondPremolar(b);
    case 'first-molar':
      return upper ? upperMolar(b, 'first') : lowerMolar(b, 'first');
    case 'second-molar':
      return upper ? upperMolar(b, 'second') : lowerMolar(b, 'second');
    default:
      return upper ? upperMolar(b, 'third') : lowerMolar(b, 'third');
  }
}

// ------------------------------------------------------------------------------------------------ helpers

/** Normalised z of the crown's buccolingual centre at height u (for pulp horns of anterior teeth). */
function zMidN(b: ModelBuilder, u: number, f = 0.85): number {
  return (b.zMid(u) * f) / (b.BL / 2);
}

/** Lingual anatomy of incisors/canines: cingulum bulge and a shovel-shaped lingual fossa. */
function lingualAnatomy(
  b: ModelBuilder,
  o: { cingU: number; cingRx: number; cingRz: number; cingOut: number; cingX?: number; fossaU: number; fossaRx: number; fossaRy: number; fossaDepth: number },
): void {
  const { A, H } = b;
  // Cingulum: a rounded bulge on the cervical third of the lingual surface.
  b.blob(
    'add',
    [(o.cingX ?? 0) * A, o.cingU * H, -b.zL(o.cingU) + o.cingRz - o.cingOut],
    [o.cingRx * A, 0.17 * H, o.cingRz],
    0.7,
  );
  // Lingual fossa: a shallow scoop bounded by the marginal ridges (which remain because the scoop is narrower).
  const rz = 1.5;
  b.blob('sub', [0, o.fossaU * H, -b.zL(o.fossaU) - rz + o.fossaDepth], [o.fossaRx * A, o.fossaRy * H, rz], 0.45);
}

/** A vertical ridge on the labial/buccal face (canines, upper first premolar), as a tapered capsule. */
function facialRidge(b: ModelBuilder, x: number, uTop: number, uBot: number, rTop: number, rBot: number, out: number): void {
  const { A, H } = b;
  b.capsule(
    'add',
    [x * A, uTop * H, b.zB(uTop) - rTop + out],
    [x * 0.5 * A, uBot * H, b.zB(uBot) - rBot + out * 0.6],
    rTop,
    rBot,
    0.85,
  );
}

/** A groove running down the buccal face from the occlusal outline (molars), ending in a small pit. */
function buccalGroove(b: ModelBuilder, x: number, uTop: number, uBot: number, depth: number): void {
  const { A, H } = b;
  const r = 0.32;
  b.capsule('sub', [x * A, uTop * H, b.zB(uTop) + r - depth], [x * A * 0.96, uBot * H, b.zB(uBot) + r * 0.7 - depth * 0.8], r, r * 0.7, 0.22);
  b.blob('sub', [x * A * 0.96, uBot * H, b.zB(uBot) + 0.32 - depth * 0.9], [0.4, 0.4, 0.32], 0.2);
}

function lingualGroove(b: ModelBuilder, x: number, uTop: number, uBot: number, depth: number): void {
  const { A, H } = b;
  const r = 0.3;
  b.capsule('sub', [x * A, uTop * H, -b.zL(uTop) - r + depth], [x * A, uBot * H, -b.zL(uBot) - r * 0.7 + depth * 0.7], r, r * 0.7, 0.22);
}

// ------------------------------------------------------------------------------------------------ incisors

function upperIncisor(b: ModelBuilder, lateral: boolean): void {
  b.crown({
    xM: [[0.3, 0.55, 's'], [0.6, 0.9, 's'], [0.8, 1, 's'], [1, lateral ? 0.95 : 0.985, 'a'], [1.3, lateral ? 0.95 : 0.985, 'a']],
    xD: lateral
      ? [[0.3, 0.55, 's'], [0.55, 0.94, 's'], [0.7, 1, 's'], [0.88, 0.9, 'a'], [1, 0.74, 'a'], [1.3, 0.74, 'a']]
      : [[0.3, 0.55, 's'], [0.58, 0.92, 's'], [0.74, 1, 's'], [0.92, 0.95, 'a'], [1, 0.86, 'a'], [1.3, 0.86, 'a']],
    zB: [[0.18, 1, 's'], [0.5, 0.84, 'a'], [0.8, 0.52, 'a'], [1, 0.3, 'a'], [1.3, 0.3, 'a']],
    zL: [[0.2, 1, 's'], [0.42, 0.74, 'a'], [0.7, 0.3, 'a'], [1, 0.05, 'a'], [1.3, 0.05, 'a']],
    sq: [
      [0, 0.2],
      [0.5, 0.42],
      [1, 0.35],
    ],
    kTop: lateral ? 0.7 : 0.45,
    kTopD: lateral ? 1.9 : 1.3,
  });
  b.incisal(1, lateral ? 0.4 : 0.15);
  lingualAnatomy(b, {
    cingU: 0.2,
    cingX: -0.06,
    cingRx: lateral ? 0.42 : 0.45,
    cingRz: 0.8,
    cingOut: 0.2,
    fossaU: 0.56,
    fossaRx: 0.58,
    fossaRy: 0.3,
    fossaDepth: lateral ? 0.65 : 0.55,
  });
  b.singleRoot({
    tipX: lateral ? 0.6 : 0.75,
    tipZ: lateral ? 0.72 : 0.85,
    p: lateral ? 1.15 : 1.05,
    bendX: lateral ? -0.9 : -0.25,
    bendZ: -0.15,
    sq: 0.25,
  });
  b.pulp({
    canal: 0.24,
    chamber: 0.42,
    flatten: 0.72,
    roof: 0.5,
    horns: [
      { x: -0.42, z: zMidN(b, 0.6), h: 0.6, r: 0.32 },
      { x: 0.0, z: zMidN(b, 0.6), h: 0.62, r: 0.32 },
      { x: 0.42, z: zMidN(b, 0.6), h: 0.6, r: 0.32 },
    ],
  });
  b.cejM = lateral ? 3.0 : 3.5;
  b.cejD = lateral ? 2.2 : 2.5;
  b.enamel = { cej: 0.3, axial: 1.0, top: 1.7 };
}

function lowerIncisor(b: ModelBuilder, lateral: boolean): void {
  b.crown({
    xM: [[0.3, 0.45, 's'], [0.7, 0.92, 's'], [0.9, 1, 's'], [1, 1, 'a'], [1.3, 1, 'a']],
    xD: lateral
      ? [[0.3, 0.45, 's'], [0.65, 0.95, 's'], [0.82, 1, 's'], [1, 0.93, 'a'], [1.3, 0.93, 'a']]
      : [[0.3, 0.45, 's'], [0.7, 0.92, 's'], [0.9, 1, 's'], [1, 1, 'a'], [1.3, 1, 'a']],
    zB: [[0.15, 1, 's'], [0.5, 0.76, 'a'], [0.8, 0.4, 'a'], [1, 0.13, 'a'], [1.3, 0.13, 'a']],
    zL: [[0.18, 1, 's'], [0.42, 0.76, 'a'], [0.75, 0.42, 'a'], [1, 0.32, 'a'], [1.3, 0.32, 'a']],
    sq: [
      [0, 0.25],
      [1, 0.32],
    ],
    kTop: 0.35,
    kTopD: lateral ? 0.75 : 0.35,
  });
  b.incisal(1, 0);
  lingualAnatomy(b, {
    cingU: 0.22,
    cingRx: 0.38,
    cingRz: 0.6,
    cingOut: 0.25,
    fossaU: 0.58,
    fossaRx: 0.55,
    fossaRy: 0.28,
    fossaDepth: 0.3,
  });
  b.singleRoot({ tipX: 0.45, tipZ: 0.75, p: 1.3, bendX: -0.2, bendZ: 0, sq: 0.4, groove: 0.28 });
  b.pulp({
    canal: 0.24,
    chamber: 0.4,
    flatten: 0.75,
    roof: 0.5,
    horns: [{ x: 0, z: zMidN(b, 0.6), h: 0.6, r: 0.3 }],
  });
  b.cejM = 2.8;
  b.cejD = 2.5;
  b.enamel = { cej: 0.3, axial: 0.9, top: 1.5 };
}

// ------------------------------------------------------------------------------------------------ canines

function canineLingual(b: ModelBuilder, strength: number): void {
  const { A, H } = b;
  b.blob('add', [0, 0.2 * H, -b.zL(0.2) + 0.95 - 0.25 * strength], [0.5 * A, 0.18 * H, 0.95], 0.8);
  // lingual ridge from the cusp tip to the cingulum
  b.capsule('add', [0.06 * A, 0.86 * H, -b.zL(0.86) + 0.55 - 0.12 * strength], [0, 0.34 * H, -b.zL(0.34) + 0.75 - 0.1 * strength], 0.55, 0.75, 0.6);
  // mesial and distal lingual fossae
  for (const s of [1, -1]) {
    b.blob('sub', [s * 0.45 * A, 0.58 * H, -b.zL(0.58) - 1.25 + 0.35 * strength], [0.3 * A, 0.22 * H, 1.25], 0.4);
  }
}

function upperCanine(b: ModelBuilder): void {
  b.crown({
    xM: [[0.35, 0.6, 's'], [0.75, 1, 's'], [1, 0.97, 'a'], [1.3, 0.97, 'a']],
    xD: [[0.35, 0.6, 's'], [0.62, 1, 's'], [1, 0.95, 'a'], [1.3, 0.95, 'a']],
    zB: [[0.22, 1, 's'], [0.6, 0.8, 'a'], [0.85, 0.52, 'a'], [1, 0.32, 'a'], [1.3, 0.32, 'a']],
    zL: [[0.2, 1, 's'], [0.5, 0.64, 'a'], [0.8, 0.32, 'a'], [1, 0.13, 'a'], [1.3, 0.13, 'a']],
    sq: [
      [0, 0.15],
      [1, 0.15],
    ],
    kTop: 0.5,
  });
  b.occlusal({
    cusps: [{ x: 0.08, z: 0.08, h: 1, slope: 1.6, rho: 0.6 }],
    ridges: [
      { a: [0.08, 0.08, 1], b: [0.98, 0.1, 0.76], slope: 1.25, rho: 0.35 },
      { a: [0.08, 0.08, 1], b: [-0.98, 0.04, 0.66], slope: 1.25, rho: 0.35 },
    ],
    floor: 0.45,
    k: 0.4,
  });
  facialRidge(b, 0.06, 0.88, 0.3, 0.95, 1.25, 0.2);
  canineLingual(b, 1);
  b.singleRoot({ tipX: 0.75, tipZ: 1.0, p: 1.5, bendX: -0.7, bendZ: 0, sq: 0.32, groove: 0.25 });
  b.pulp({
    canal: 0.24,
    chamber: 0.4,
    flatten: 0.6,
    roof: 0.55,
    horns: [{ x: 0.06, z: zMidN(b, 0.66), h: 0.66, r: 0.4 }],
  });
  b.cejM = 2.5;
  b.cejD = 1.6;
  b.enamel = { cej: 0.3, axial: 1.1, top: 2.2 };
}

function lowerCanine(b: ModelBuilder): void {
  b.crown({
    xM: [[0.3, 0.5, 's'], [0.82, 1, 's'], [1, 0.97, 'a'], [1.3, 0.97, 'a']],
    xD: [[0.3, 0.5, 's'], [0.65, 1, 's'], [1, 0.95, 'a'], [1.3, 0.95, 'a']],
    zB: [[0.2, 1, 's'], [0.6, 0.76, 'a'], [0.9, 0.42, 'a'], [1, 0.3, 'a'], [1.3, 0.3, 'a']],
    zL: [[0.2, 1, 's'], [0.55, 0.62, 'a'], [0.85, 0.32, 'a'], [1, 0.18, 'a'], [1.3, 0.18, 'a']],
    sq: [
      [0, 0.18],
      [1, 0.18],
    ],
    kTop: 0.5,
  });
  b.occlusal({
    cusps: [{ x: 0.12, z: 0.0, h: 1, slope: 1.5, rho: 0.7 }],
    ridges: [
      { a: [0.12, 0, 1], b: [0.98, 0.05, 0.84], slope: 1.15, rho: 0.4 },
      { a: [0.12, 0, 1], b: [-0.98, 0, 0.7], slope: 1.15, rho: 0.4 },
    ],
    floor: 0.5,
    k: 0.35,
  });
  facialRidge(b, 0.08, 0.86, 0.35, 0.85, 1.1, 0.1);
  canineLingual(b, 0.4);
  b.singleRoot({ tipX: 0.6, tipZ: 0.95, p: 1.5, bendX: -0.5, bendZ: 0, sq: 0.36, groove: 0.3 });
  b.pulp({
    canal: 0.24,
    chamber: 0.4,
    flatten: 0.6,
    roof: 0.55,
    horns: [{ x: 0.1, z: zMidN(b, 0.66), h: 0.66, r: 0.38 }],
  });
  b.cejM = 2.5;
  b.cejD = 1.8;
  b.enamel = { cej: 0.3, axial: 1.0, top: 2.0 };
}

// ------------------------------------------------------------------------------------------------ premolars

function upperPremolar(b: ModelBuilder, first: boolean): void {
  const { A, H } = b;
  b.crown({
    xM: [[0.35, 0.65, 's'], [0.72, 1, 's'], [1, 0.8, 'a'], [1.3, 0.8, 'a']],
    xD: [[0.35, 0.65, 's'], [first ? 0.65 : 0.7, 1, 's'], [1, 0.8, 'a'], [1.3, 0.8, 'a']],
    zB: [[0.25, 1, 's'], [0.65, 0.88, 'a'], [1, 0.62, 'a'], [1.3, 0.62, 'a']],
    zL: [[0.45, 1, 's'], [0.8, 0.84, 'a'], [1, 0.6, 'a'], [1.3, 0.6, 'a']],
    sq: [
      [0, 0.3],
      [1, 0.42],
    ],
    kTop: 0.6,
  });
  const pH = first ? 0.84 : 0.94;
  const bx = first ? -0.06 : 0;
  const px = first ? 0.1 : 0.02;
  b.occlusal({
    cusps: [
      { x: bx, z: 0.42, h: 1, slope: 0.95, sb: 1.45, rho: 0.8 },
      { x: px, z: -0.42, h: pH, slope: 0.85, sl: 1.35, rho: 0.9 },
    ],
    ridges: [
      { a: [bx, 0.4, 0.97], b: [0, 0.07, 0.71], slope: 0.9, rho: 0.5 },
      { a: [px, -0.4, pH - 0.03], b: [0.02, -0.08, 0.69], slope: 0.9, rho: 0.5 },
      { a: [0.8, 0.36, 0.76], b: [0.8, -0.32, 0.72], slope: 1.1, rho: 0.4 },
      { a: [-0.8, 0.36, 0.74], b: [-0.8, -0.32, 0.7], slope: 1.1, rho: 0.4 },
    ],
    grooves: [
      { pts: first ? [[0.55, 0], [-0.55, 0]] : [[0.4, 0], [-0.4, 0]], depth: 0.5, width: 0.32 },
      ...(first ? [{ pts: [[0.55, 0], [0.98, 0.08]] as [number, number][], depth: 0.32, width: 0.26 }] : []),
      ...(!first
        ? [
            { pts: [[0.4, 0], [0.62, 0.28]] as [number, number][], depth: 0.25, width: 0.25 },
            { pts: [[0.4, 0], [0.62, -0.26]] as [number, number][], depth: 0.25, width: 0.25 },
            { pts: [[-0.4, 0], [-0.62, 0.28]] as [number, number][], depth: 0.25, width: 0.25 },
            { pts: [[-0.4, 0], [-0.62, -0.26]] as [number, number][], depth: 0.25, width: 0.25 },
          ]
        : []),
    ],
    pits: [
      { x: first ? 0.55 : 0.4, z: 0, depth: 0.3, width: 0.45 },
      { x: first ? -0.55 : -0.4, z: 0, depth: 0.3, width: 0.45 },
    ],
    floor: 0.64,
    k: 0.6,
  });
  if (first) facialRidge(b, -0.04, 0.9, 0.35, 0.9, 1.15, 0.12);
  // Mesial crown concavity of the upper first premolar (canine fossa continuation).
  if (first) b.blob('sub', [b.xM(0.25) + 1.2, 0.22 * H, 0], [1.4, 0.2 * H, 0.32 * b.BL], 0.5);
  if (first && b.input.rootCount >= 2) {
    const L = b.L;
    const r = (side: 1 | -1, apexF: number): RootSpec => ({
      name: side > 0 ? 'B' : 'P',
      base: b.rootPt(0, -0.36 * L, side * 0.46),
      apex: b.rootPt(-0.12, -L * apexF, side * 0.62),
      bend: [-0.45, 0],
      rx0: 0.72 * b.a0,
      rz0: 0.44 * b.b0,
      rxT: 0.48,
      rzT: 0.52,
      p: 1.1,
    });
    b.multiRoot({ trunk: 0.5 * L, kRoot: 1.15, kBottom: 1.4, trunkTaper: 0.2, roots: [r(1, 1), r(-1, 0.96)] });
  } else {
    b.singleRoot({ tipX: 0.62, tipZ: 0.95, p: 1.35, bendX: -0.6, bendZ: 0, sq: 0.32, groove: first ? 0.38 : 0.22 });
  }
  b.pulp({
    canal: 0.24,
    chamber: 0.42,
    flatten: 0,
    roof: 0.44,
    horns: [
      { x: bx * 0.8, z: 0.36, h: 0.62, r: 0.38 },
      { x: px * 0.8, z: -0.34, h: first ? 0.55 : 0.58, r: 0.36 },
    ],
  });
  b.cejM = first ? 1.1 : 1.0;
  b.cejD = first ? 0.8 : 0.75;
  b.enamel = { cej: 0.3, axial: 1.3, top: 2.1 };
  void A;
}

function lowerFirstPremolar(b: ModelBuilder): void {
  b.crown({
    xM: [[0.35, 0.65, 's'], [0.75, 1, 's'], [1, 0.82, 'a'], [1.3, 0.82, 'a']],
    xD: [[0.35, 0.65, 's'], [0.65, 1, 's'], [1, 0.82, 'a'], [1.3, 0.82, 'a']],
    zB: [[0.22, 1, 's'], [0.6, 0.78, 'a'], [1, 0.46, 'a'], [1.3, 0.46, 'a']],
    zL: [[0.3, 1, 's'], [0.65, 0.94, 'a'], [1, 0.72, 'a'], [1.3, 0.72, 'a']],
    buccalShare: 0.56,
    sq: [
      [0, 0.25],
      [1, 0.3],
    ],
    kTop: 0.6,
  });
  b.occlusal({
    cusps: [
      { x: 0.04, z: 0.18, h: 1, slope: 1.0, sb: 1.3, rho: 0.8 },
      { x: 0.15, z: -0.6, h: 0.62, slope: 0.95, rho: 0.6 },
    ],
    ridges: [
      { a: [0.04, 0.15, 0.97], b: [0.13, -0.52, 0.62], slope: 1.0, rho: 0.45 },
      { a: [0.8, 0.12, 0.72], b: [0.75, -0.45, 0.6], slope: 1.1, rho: 0.4 },
      { a: [-0.8, 0.12, 0.72], b: [-0.78, -0.45, 0.6], slope: 1.1, rho: 0.4 },
    ],
    grooves: [{ pts: [[0.45, -0.15], [0.6, -0.75], [0.66, -1.05]], depth: 0.38, width: 0.28 }],
    pits: [
      { x: 0.45, z: -0.12, depth: 0.42, width: 0.45 },
      { x: -0.45, z: -0.1, depth: 0.42, width: 0.45 },
    ],
    floor: 0.55,
    k: 0.5,
  });
  facialRidge(b, 0.04, 0.88, 0.4, 0.85, 1.05, 0.08);
  b.singleRoot({ tipX: 0.6, tipZ: 0.7, p: 1.15, bendX: -0.35, bendZ: 0, sq: 0.25 });
  b.pulp({
    canal: 0.25,
    chamber: 0.42,
    roof: 0.44,
    horns: [
      { x: 0.04, z: 0.12, h: 0.62, r: 0.4 },
      { x: 0.12, z: -0.45, h: 0.45, r: 0.3 },
    ],
  });
  b.cejM = 0.9;
  b.cejD = 0.7;
  b.enamel = { cej: 0.3, axial: 1.2, top: 2.0 };
}

function lowerSecondPremolar(b: ModelBuilder): void {
  const three = b.input.cuspCount >= 3;
  b.crown({
    xM: [[0.35, 0.65, 's'], [0.72, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']],
    xD: [[0.35, 0.65, 's'], [0.62, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']],
    zB: [[0.22, 1, 's'], [0.65, 0.85, 'a'], [1, 0.58, 'a'], [1.3, 0.58, 'a']],
    zL: [[0.4, 1, 's'], [0.75, 0.9, 'a'], [1, 0.76, 'a'], [1.3, 0.76, 'a']],
    buccalShare: 0.52,
    sq: [
      [0, 0.3],
      [1, 0.42],
    ],
    kTop: 0.6,
  });
  if (three) {
    b.occlusal({
      cusps: [
        { x: 0, z: 0.36, h: 1, slope: 0.95, sb: 1.3, rho: 0.85 },
        { x: 0.42, z: -0.5, h: 0.88, slope: 0.9, sl: 1.3, rho: 0.75 },
        { x: -0.42, z: -0.52, h: 0.8, slope: 0.9, sl: 1.3, rho: 0.75 },
      ],
      ridges: [
        { a: [0, 0.34, 0.97], b: [0, 0.02, 0.7], slope: 0.9, rho: 0.5 },
        { a: [0.82, 0.3, 0.73], b: [0.8, -0.4, 0.71], slope: 1.1, rho: 0.4 },
        { a: [-0.82, 0.3, 0.71], b: [-0.8, -0.4, 0.69], slope: 1.1, rho: 0.4 },
      ],
      grooves: [
        { pts: [[-0.05, -0.12], [0.5, 0.02]], depth: 0.45, width: 0.3 },
        { pts: [[-0.05, -0.12], [-0.5, 0.02]], depth: 0.45, width: 0.3 },
        { pts: [[-0.05, -0.12], [0, -0.75], [0.02, -1.05]], depth: 0.42, width: 0.28 },
      ],
      pits: [
        { x: -0.05, z: -0.12, depth: 0.35, width: 0.5 },
        { x: 0.5, z: 0.02, depth: 0.25, width: 0.4 },
        { x: -0.5, z: 0.02, depth: 0.25, width: 0.4 },
      ],
      floor: 0.62,
      k: 0.6,
    });
  } else {
    b.occlusal({
      cusps: [
        { x: 0, z: 0.36, h: 1, slope: 0.95, sb: 1.3, rho: 0.85 },
        { x: 0.05, z: -0.48, h: 0.86, slope: 0.9, sl: 1.3, rho: 0.8 },
      ],
      ridges: [
        { a: [0.82, 0.3, 0.73], b: [0.8, -0.4, 0.71], slope: 1.1, rho: 0.4 },
        { a: [-0.82, 0.3, 0.71], b: [-0.8, -0.4, 0.69], slope: 1.1, rho: 0.4 },
      ],
      grooves: [{ pts: [[0.5, -0.02], [-0.5, -0.02]], depth: 0.45, width: 0.3 }],
      pits: [
        { x: 0.5, z: -0.02, depth: 0.25, width: 0.4 },
        { x: -0.5, z: -0.02, depth: 0.25, width: 0.4 },
      ],
      floor: 0.62,
      k: 0.6,
    });
  }
  b.singleRoot({ tipX: 0.62, tipZ: 0.75, p: 1.2, bendX: -0.4, bendZ: 0, sq: 0.25 });
  b.pulp({
    canal: 0.25,
    chamber: 0.42,
    roof: 0.44,
    horns: three
      ? [
          { x: 0, z: 0.3, h: 0.62, r: 0.4 },
          { x: 0.36, z: -0.4, h: 0.55, r: 0.32 },
          { x: -0.36, z: -0.42, h: 0.5, r: 0.28 },
        ]
      : [
          { x: 0, z: 0.3, h: 0.62, r: 0.4 },
          { x: 0.04, z: -0.4, h: 0.55, r: 0.34 },
        ],
  });
  b.cejM = 0.9;
  b.cejD = 0.7;
  b.enamel = { cej: 0.3, axial: 1.3, top: 2.1 };
}

// ------------------------------------------------------------------------------------------------ molars

type UpperMolarVariant = 'first' | 'second' | 'third' | 'primary-second';

function upperMolar(b: ModelBuilder, v: UpperMolarVariant): void {
  const { A, H, L } = b;
  const primary = v === 'primary-second';
  const third = v === 'third';
  const fourCusps = !third || b.input.cuspCount >= 4;
  b.crown({
    xM: primary
      ? [[0.18, 0.75, 's'], [0.5, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']]
      : [[0.3, 0.6, 's'], [0.68, 1, 's'], [1, 0.86, 'a'], [1.3, 0.86, 'a']],
    xD: primary
      ? [[0.18, 0.75, 's'], [0.45, 1, 's'], [1, 0.8, 'a'], [1.3, 0.8, 'a']]
      : [[0.3, 0.6, 's'], [0.55, 1, 's'], [1, third ? 0.74 : 0.82, 'a'], [1.3, third ? 0.74 : 0.82, 'a']],
    zB: primary
      ? [[0.16, 1, 's'], [0.6, 0.88, 'a'], [1, 0.74, 'a'], [1.3, 0.74, 'a']]
      : [[0.22, 1, 's'], [0.65, 0.92, 'a'], [1, 0.76, 'a'], [1.3, 0.76, 'a']],
    zL: primary
      ? [[0.35, 1, 's'], [0.75, 0.9, 'a'], [1, 0.72, 'a'], [1.3, 0.72, 'a']]
      : [[0.42, 1, 's'], [0.75, 0.9, 'a'], [1, 0.72, 'a'], [1.3, 0.72, 'a']],
    sq: [
      [0, 0.42],
      [1, third ? 0.42 : 0.58],
    ],
    shear: v === 'second' ? 0.22 : third ? 0.18 : 0.16,
    kTop: 0.7,
  });
  const dpH = v === 'first' || primary ? 0.84 : 0.76;
  const cusps = [
    { x: 0.48, z: 0.56, h: 0.97, slope: 0.85, sb: 1.5, rho: 1.0 },
    { x: -0.42, z: 0.58, h: 0.92, slope: 0.85, sb: 1.5, rho: 1.0 },
    { x: 0.26, z: -0.5, h: 1, slope: 0.75, sl: 1.4, rho: 1.25 },
  ];
  if (fourCusps) cusps.push({ x: -0.56, z: -0.55, h: dpH, slope: 0.9, sl: 1.4, rho: v === 'first' || primary ? 0.85 : 0.7 });
  const ridges: { a: [number, number, number]; b: [number, number, number]; slope: number; rho: number }[] = [
    { a: [0.26, -0.5, 0.95], b: [-0.42, 0.58, 0.89], slope: 0.8, rho: 0.6 }, // oblique ridge
    { a: [0.46, 0.53, 0.94], b: [0.22, 0.13, 0.72], slope: 0.9, rho: 0.5 }, // MB triangular
    { a: [0.84, 0.5, 0.77], b: [0.82, -0.45, 0.75], slope: 1.0, rho: 0.45 }, // mesial marginal
    { a: [-0.84, 0.5, 0.72], b: [-0.84, -0.45, 0.7], slope: 1.0, rho: 0.45 }, // distal marginal
  ];
  if (fourCusps) ridges.push({ a: [-0.54, -0.52, dpH - 0.03], b: [-0.36, -0.16, 0.68], slope: 0.9, rho: 0.5 });
  b.occlusal({
    cusps,
    ridges,
    grooves: [
      { pts: [[0.62, 0.02], [0.12, 0.08]], depth: 0.55, width: 0.32 },
      { pts: [[0.12, 0.08], [0.04, 0.6], [0.03, 1.05]], depth: 0.5, width: 0.3 },
      { pts: [[0.12, 0.08], [-0.16, -0.16]], depth: 0.25, width: 0.28 },
      ...(fourCusps
        ? [{ pts: [[-0.62, 0.05], [-0.26, -0.3], [-0.14, -0.7], [-0.12, -1.05]] as [number, number][], depth: 0.5, width: 0.3 }]
        : [{ pts: [[-0.55, 0.05], [-0.3, -0.25]] as [number, number][], depth: 0.4, width: 0.3 }]),
    ],
    pits: [
      { x: 0.62, z: 0.02, depth: 0.3, width: 0.45 },
      { x: 0.12, z: 0.08, depth: 0.4, width: 0.5 },
      { x: -0.62, z: 0.05, depth: 0.3, width: 0.45 },
    ],
    floor: 0.6,
    k: 0.7,
  });
  buccalGroove(b, 0.03, 0.92, 0.6, 0.32);
  if (fourCusps) lingualGroove(b, -0.13, 0.85, 0.5, 0.3);
  // Tubercle of Carabelli on the palatal surface of the mesiopalatal cusp (first molars, primary second molars).
  if (v === 'first' || primary) {
    b.blob('add', [0.34 * A, 0.5 * H, -b.zL(0.5) + 0.25], [0.2 * A, 0.15 * H, 0.62], 0.5);
  }
  if (primary) {
    // Prominent buccal cervical ridge of primary molars.
    b.capsule('add', [0.5 * A, 0.16 * H, b.zB(0.16) - 0.55], [-0.4 * A, 0.15 * H, b.zB(0.15) - 0.6], 0.75, 0.65, 0.7);
  }
  // Roots.
  const a0 = b.a0;
  const b0 = b.b0;
  if (b.input.rootCount <= 1) {
    b.singleRoot({ tipX: 1.2, tipZ: 1.4, p: 1.3, bendX: -1.0, bendZ: 0, sq: 0.35, groove: 0.4 });
  } else if (primary) {
    const trunk = 1.5;
    b.multiRoot({
      trunk,
      kRoot: 0.9,
      kBottom: 1.0,
      trunkTaper: 0.12,
      roots: [
        { name: 'MV', base: [0.45 * a0, -0.9, 0.4 * b0], apex: [1.2 * a0, -0.94 * L, 1.0 * b0], bend: [-0.7, -0.3], rx0: 0.85, rz0: 1.45, rxT: 0.42, rzT: 0.55, p: 1.0 },
        { name: 'DV', base: [-0.5 * a0, -0.9, 0.4 * b0], apex: [-1.15 * a0, -0.86 * L, 0.95 * b0], bend: [0.3, -0.3], rx0: 0.8, rz0: 1.05, rxT: 0.42, rzT: 0.48, p: 1.0 },
        { name: 'P', base: [0.1 * a0, -0.9, -0.45 * b0], apex: [0.1 * a0, -L, -1.35 * b0], bend: [0, 0.6], rx0: 1.05, rz0: 1.05, rxT: 0.5, rzT: 0.5, p: 1.0 },
      ],
    });
  } else {
    const conv = v === 'first' ? 1 : v === 'second' ? 0.72 : 0.35;
    const roots: RootSpec[] = [
      {
        name: 'MV',
        base: [0.42 * a0, -2.0, 0.5 * b0],
        apex: [(0.42 - 0.05 * (1 - conv)) * a0, -0.93 * L, (0.3 + 0.35 * conv) * b0],
        bend: [-0.75, 0],
        rx0: 0.32 * a0,
        rz0: 0.46 * b0,
        rxT: 0.55,
        rzT: 0.8,
        p: 1.25,
      },
      {
        name: 'DV',
        base: [-0.5 * a0, -2.0, 0.5 * b0],
        apex: [(-0.3 - 0.35 * conv) * a0, -0.85 * L, (0.25 + 0.35 * conv) * b0],
        bend: [-0.3, 0],
        rx0: 0.3 * a0,
        rz0: 0.3 * b0,
        rxT: 0.55,
        rzT: 0.6,
        p: 1.2,
      },
      {
        name: 'P',
        base: [0.24 * a0, -2.0, -0.45 * b0],
        apex: [0.26 * a0, -L, -(0.35 + 0.8 * conv) * b0],
        bend: [0, 0.55 * conv],
        rx0: 0.44 * a0,
        rz0: 0.34 * b0,
        rxT: 0.65,
        rzT: 0.65,
        p: 1.2,
      },
    ];
    b.multiRoot({
      trunk: v === 'first' ? 4.0 : v === 'second' ? 4.5 : 5.0,
      kRoot: third ? 1.7 : 1.3,
      kBottom: 1.5,
      trunkTaper: 0.12,
      roots: b.input.rootCount === 2 ? fuse(roots, 0, 1) : roots,
    });
  }
  b.pulp({
    canal: primary ? 0.28 : 0.22,
    chamber: primary ? 0.52 : 0.42,
    roof: primary ? 0.4 : 0.32,
    floor: primary ? -0.9 : -1.9,
    horns: [
      { x: 0.42, z: 0.45, h: primary ? 0.66 : 0.55, r: 0.42 },
      { x: -0.38, z: 0.47, h: primary ? 0.6 : 0.52, r: 0.4 },
      { x: 0.24, z: -0.4, h: primary ? 0.62 : 0.55, r: 0.45 },
      ...(fourCusps ? [{ x: -0.48, z: -0.44, h: primary ? 0.52 : 0.46, r: 0.34 }] : []),
    ],
  });
  b.cejM = primary ? 0.5 : 0.8;
  b.cejD = primary ? 0.4 : 0.6;
  b.enamel = primary ? { cej: 0.25, axial: 0.6, top: 1.0 } : { cej: 0.3, axial: 1.4, top: 2.5 };
}

/** Fuses roots i and j into one (for unusual root counts). */
function fuse(roots: RootSpec[], i: number, j: number): RootSpec[] {
  const a = roots[i];
  const c = roots[j];
  const m = (p: readonly number[], q: readonly number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2] as [number, number, number];
  const fused: RootSpec = {
    name: a.name + c.name,
    base: m(a.base, c.base),
    apex: m(a.apex, c.apex),
    bend: [((a.bend?.[0] ?? 0) + (c.bend?.[0] ?? 0)) / 2, 0],
    rx0: a.rx0 + c.rx0 * 0.6,
    rz0: Math.max(a.rz0, c.rz0),
    rxT: Math.max(a.rxT, c.rxT),
    rzT: Math.max(a.rzT, c.rzT),
    p: a.p,
  };
  return [fused, ...roots.filter((_, k) => k !== i && k !== j)];
}

type LowerMolarVariant = 'first' | 'second' | 'third' | 'primary-second';

function lowerMolar(b: ModelBuilder, v: LowerMolarVariant): void {
  const { L } = b;
  const primary = v === 'primary-second';
  const five = v === 'first' || primary || (v === 'third' && b.input.cuspCount >= 5);
  b.crown({
    xM: primary
      ? [[0.18, 0.75, 's'], [0.5, 1, 's'], [1, 0.88, 'a'], [1.3, 0.88, 'a']]
      : [[0.3, 0.62, 's'], [0.7, 1, 's'], [1, 0.88, 'a'], [1.3, 0.88, 'a']],
    xD: primary
      ? [[0.18, 0.75, 's'], [0.45, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']]
      : [[0.3, 0.62, 's'], [0.55, 1, 's'], [1, v === 'third' ? 0.76 : 0.84, 'a'], [1.3, v === 'third' ? 0.76 : 0.84, 'a']],
    zB: primary
      ? [[0.14, 1, 's'], [0.6, 0.86, 'a'], [1, 0.7, 'a'], [1.3, 0.7, 'a']]
      : [[0.18, 1, 's'], [0.6, 0.88, 'a'], [1, 0.7, 'a'], [1.3, 0.7, 'a']],
    zL: [[0.45, 1, 's'], [0.8, 0.94, 'a'], [1, 0.8, 'a'], [1.3, 0.8, 'a']],
    buccalShare: 0.47,
    sq: [
      [0, 0.45],
      [1, v === 'second' ? 0.62 : 0.55],
    ],
    kTop: 0.7,
  });
  const cusps = five
    ? [
        { x: 0.56, z: 0.5, h: 0.93, slope: 0.8, sb: 1.5, rho: 1.1 },
        { x: primary ? 0.0 : 0.0, z: 0.56, h: 0.9, slope: 0.8, sb: 1.5, rho: 1.1 },
        { x: -0.6, z: primary ? 0.45 : 0.36, h: primary ? 0.88 : 0.84, slope: 0.85, sb: 1.4, sd: 1.3, rho: 0.9 },
        { x: 0.5, z: -0.5, h: 1, slope: 0.85, sl: 1.5, rho: 0.9 },
        { x: -0.3, z: -0.52, h: 0.98, slope: 0.85, sl: 1.5, rho: 0.9 },
      ]
    : [
        { x: 0.5, z: 0.52, h: 0.93, slope: 0.8, sb: 1.5, rho: 1.1 },
        { x: -0.48, z: 0.52, h: 0.9, slope: 0.8, sb: 1.5, rho: 1.1 },
        { x: 0.48, z: -0.5, h: 1, slope: 0.85, sl: 1.5, rho: 0.95 },
        { x: -0.46, z: -0.5, h: 0.97, slope: 0.85, sl: 1.5, rho: 0.95 },
      ];
  const ridges: { a: [number, number, number]; b: [number, number, number]; slope: number; rho: number }[] = [
    { a: [0.86, 0.42, 0.74], b: [0.86, -0.42, 0.76], slope: 1.0, rho: 0.45 },
    { a: [-0.86, 0.3, 0.7], b: [-0.84, -0.4, 0.72], slope: 1.0, rho: 0.45 },
  ];
  for (const c of cusps) {
    const tx = c.x * 0.55;
    const tz = c.z > 0 ? 0.12 : -0.12;
    ridges.push({ a: [c.x * 0.97, c.z * 0.94, c.h - 0.03], b: [tx, tz, 0.69], slope: 0.9, rho: 0.5 });
  }
  b.occlusal({
    cusps,
    ridges,
    grooves: five
      ? [
          { pts: [[0.66, 0], [0.25, -0.02], [-0.15, 0.02], [-0.66, 0]], depth: 0.55, width: 0.3 },
          { pts: [[0.25, -0.02], [0.3, 0.55], [0.32, 1.02]], depth: 0.5, width: 0.3 },
          { pts: [[-0.32, 0.0], [-0.38, 0.5], [-0.42, 0.92]], depth: 0.45, width: 0.28 },
          { pts: [[0.1, 0.0], [0.12, -0.6], [0.12, -1.02]], depth: 0.5, width: 0.3 },
        ]
      : [
          { pts: [[0.66, 0], [-0.66, 0]], depth: 0.55, width: 0.3 },
          { pts: [[0.0, 0.0], [0.0, 1.02]], depth: 0.5, width: 0.3 },
          { pts: [[0.0, 0.0], [0.0, -1.02]], depth: 0.5, width: 0.3 },
        ],
    pits: [
      { x: 0.66, z: 0, depth: 0.3, width: 0.45 },
      { x: five ? 0.1 : 0, z: 0, depth: 0.4, width: 0.55 },
      { x: -0.66, z: 0, depth: 0.3, width: 0.45 },
    ],
    floor: 0.6,
    k: 0.7,
  });
  if (five) {
    buccalGroove(b, 0.3, 0.92, 0.58, 0.3);
    buccalGroove(b, -0.38, 0.9, 0.7, 0.22);
  } else buccalGroove(b, 0.0, 0.92, 0.6, 0.3);
  lingualGroove(b, five ? 0.12 : 0, 0.88, 0.62, 0.25);
  if (primary) {
    b.capsule('add', [0.55 * b.A, 0.15 * b.H, b.zB(0.15) - 0.55], [-0.3 * b.A, 0.14 * b.H, b.zB(0.14) - 0.6], 0.7, 0.6, 0.7);
  }
  const a0 = b.a0;
  const b0 = b.b0;
  if (b.input.rootCount <= 1) {
    b.singleRoot({ tipX: 1.2, tipZ: 1.5, p: 1.3, bendX: -1.0, bendZ: 0, sq: 0.4, groove: 0.45 });
  } else if (primary) {
    b.multiRoot({
      trunk: 1.3,
      kRoot: 0.9,
      kBottom: 1.0,
      trunkTaper: 0.1,
      roots: [
        { name: 'M', base: [0.5 * a0, -0.7, 0], apex: [1.05 * a0, -L, 0], bend: [-0.4, 0], rx0: 0.8, rz0: 0.62 * b0, rxT: 0.42, rzT: 0.7, p: 1.0 },
        { name: 'D', base: [-0.5 * a0, -0.7, 0], apex: [-1.05 * a0, -0.92 * L, 0], bend: [0.3, 0], rx0: 0.78, rz0: 0.52 * b0, rxT: 0.42, rzT: 0.62, p: 1.0 },
      ],
    });
  } else {
    const conv = v === 'first' ? 1 : v === 'second' ? 0.7 : 0.3;
    b.multiRoot({
      trunk: v === 'first' ? 3.2 : v === 'second' ? 3.6 : 4.2,
      kRoot: v === 'third' ? 1.7 : 1.3,
      kBottom: 1.5,
      trunkTaper: 0.12,
      roots: [
        {
          name: 'M',
          base: [0.52 * a0, -1.8, 0],
          apex: [(0.1 + 0.38 * conv) * a0, -L, -0.04 * b0],
          bend: [-1.1, 0],
          rx0: 0.3 * a0,
          rz0: 0.8 * b0,
          rxT: 0.6,
          rzT: 1.1,
          p: 1.3,
        },
        {
          name: 'D',
          base: [-0.52 * a0, -1.8, 0],
          apex: [-(0.25 + 0.4 * conv) * a0, -0.92 * L, 0],
          bend: [-0.35, 0],
          rx0: 0.3 * a0,
          rz0: 0.66 * b0,
          rxT: 0.6,
          rzT: 0.95,
          p: 1.2,
        },
      ],
    });
  }
  b.pulp({
    canal: primary ? 0.28 : 0.22,
    chamber: primary ? 0.52 : 0.42,
    roof: primary ? 0.4 : 0.34,
    floor: primary ? -0.7 : -1.7,
    horns: five
      ? [
          { x: 0.52, z: 0.42, h: primary ? 0.64 : 0.55, r: 0.42 },
          { x: 0.0, z: 0.46, h: primary ? 0.6 : 0.52, r: 0.4 },
          { x: -0.54, z: 0.3, h: primary ? 0.55 : 0.46, r: 0.34 },
          { x: 0.46, z: -0.42, h: primary ? 0.64 : 0.57, r: 0.42 },
          { x: -0.27, z: -0.44, h: primary ? 0.6 : 0.55, r: 0.4 },
        ]
      : [
          { x: 0.46, z: 0.44, h: 0.55, r: 0.42 },
          { x: -0.44, z: 0.44, h: 0.52, r: 0.4 },
          { x: 0.44, z: -0.42, h: 0.57, r: 0.42 },
          { x: -0.42, z: -0.42, h: 0.55, r: 0.4 },
        ],
  });
  b.cejM = primary ? 0.5 : 0.8;
  b.cejD = primary ? 0.4 : 0.6;
  b.enamel = primary ? { cej: 0.25, axial: 0.6, top: 1.0 } : { cej: 0.3, axial: 1.4, top: 2.5 };
}

// ------------------------------------------------------------------------------------------------ primary teeth

function primaryIncisor(b: ModelBuilder, upper: boolean, lateral: boolean): void {
  b.crown({
    xM: [[0.18, 0.72, 's'], [0.55, 1, 's'], [1, upper ? 0.97 : 0.98, 'a'], [1.3, upper ? 0.97 : 0.98, 'a']],
    xD: upper
      ? lateral
        ? [[0.18, 0.72, 's'], [0.5, 1, 's'], [0.85, 0.9, 'a'], [1, 0.72, 'a'], [1.3, 0.72, 'a']]
        : [[0.18, 0.72, 's'], [0.5, 1, 's'], [0.9, 0.92, 'a'], [1, 0.86, 'a'], [1.3, 0.86, 'a']]
      : [[0.18, 0.72, 's'], [0.55, 1, 's'], [1, lateral ? 0.92 : 0.98, 'a'], [1.3, lateral ? 0.92 : 0.98, 'a']],
    zB: [[0.12, 1, 's'], [0.5, 0.7, 'a'], [0.85, 0.38, 'a'], [1, 0.24, 'a'], [1.3, 0.24, 'a']],
    zL: [[0.15, 1, 's'], [0.45, 0.62, 'a'], [0.8, 0.22, 'a'], [1, upper ? 0.08 : 0.2, 'a'], [1.3, upper ? 0.08 : 0.2, 'a']],
    sq: [
      [0, 0.25],
      [1, 0.35],
    ],
    kTop: 0.45,
    kTopD: upper ? (lateral ? 1.4 : 0.9) : lateral ? 0.6 : 0.4,
  });
  b.incisal(1, upper && lateral ? 0.3 : 0.05);
  lingualAnatomy(b, {
    cingU: 0.18,
    cingRx: 0.45,
    cingRz: 0.6,
    cingOut: 0.12,
    fossaU: 0.58,
    fossaRx: 0.55,
    fossaRy: 0.28,
    fossaDepth: upper ? 0.35 : 0.2,
  });
  b.singleRoot({ tipX: 0.45, tipZ: 0.5, p: 1.0, bendX: -0.25, bendZ: upper ? 0.8 : 0.5, sq: 0.2 });
  b.pulp({
    canal: 0.3,
    chamber: 0.52,
    flatten: 0.6,
    roof: 0.55,
    horns: upper
      ? [
          { x: -0.38, z: zMidN(b, 0.62), h: 0.62, r: 0.3 },
          { x: 0.38, z: zMidN(b, 0.62), h: 0.62, r: 0.3 },
        ]
      : [{ x: 0, z: zMidN(b, 0.62), h: 0.62, r: 0.28 }],
  });
  b.cejM = upper ? 1.6 : 1.3;
  b.cejD = upper ? 1.3 : 1.1;
  b.enamel = { cej: 0.25, axial: 0.55, top: 0.9 };
}

function primaryCanine(b: ModelBuilder, upper: boolean): void {
  // Upper primary canine: cusp tip slightly DISTAL (mesial cusp ridge longer) — the reverse of the permanent canine.
  const tipX = upper ? -0.1 : 0.05;
  b.crown({
    xM: [[0.2, 0.72, 's'], [0.6, 1, 's'], [1, 0.97, 'a'], [1.3, 0.97, 'a']],
    xD: [[0.2, 0.72, 's'], [0.55, 1, 's'], [1, 0.96, 'a'], [1.3, 0.96, 'a']],
    zB: [[0.14, 1, 's'], [0.55, 0.78, 'a'], [0.85, 0.48, 'a'], [1, 0.3, 'a'], [1.3, 0.3, 'a']],
    zL: [[0.16, 1, 's'], [0.5, 0.64, 'a'], [0.85, 0.3, 'a'], [1, 0.14, 'a'], [1.3, 0.14, 'a']],
    sq: [
      [0, 0.2],
      [1, 0.2],
    ],
    kTop: 0.45,
  });
  b.occlusal({
    cusps: [{ x: tipX, z: 0.06, h: 1, slope: 1.6, rho: 0.5 }],
    ridges: [
      { a: [tipX, 0.06, 1], b: [0.98, 0.08, upper ? 0.62 : 0.7], slope: 1.25, rho: 0.35 },
      { a: [tipX, 0.06, 1], b: [-0.98, 0.04, upper ? 0.7 : 0.62], slope: 1.25, rho: 0.35 },
    ],
    floor: 0.4,
    k: 0.35,
  });
  canineLingual(b, upper ? 0.7 : 0.3);
  b.singleRoot({ tipX: 0.5, tipZ: 0.62, p: 1.15, bendX: -0.4, bendZ: 0.5, sq: 0.25 });
  b.pulp({
    canal: 0.3,
    chamber: 0.5,
    flatten: 0.55,
    roof: 0.55,
    horns: [{ x: tipX, z: zMidN(b, 0.66), h: 0.68, r: 0.36 }],
  });
  b.cejM = 1.2;
  b.cejD = 1.0;
  b.enamel = { cej: 0.25, axial: 0.6, top: 1.0 };
}

function primaryUpperFirstMolar(b: ModelBuilder): void {
  const { A, H, L } = b;
  b.crown({
    xM: [[0.18, 0.78, 's'], [0.45, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']],
    xD: [[0.18, 0.78, 's'], [0.42, 1, 's'], [1, 0.8, 'a'], [1.3, 0.8, 'a']],
    zB: [[0.15, 1, 's'], [0.6, 0.86, 'a'], [1, 0.72, 'a'], [1.3, 0.72, 'a']],
    zL: [[0.35, 1, 's'], [0.75, 0.84, 'a'], [1, 0.62, 'a'], [1.3, 0.62, 'a']],
    sq: [
      [0, 0.4],
      [1, 0.45],
    ],
    shear: 0.1,
    kTop: 0.65,
  });
  b.occlusal({
    cusps: [
      { x: 0.42, z: 0.5, h: 1, slope: 0.75, sb: 1.4, rho: 1.0 },
      { x: -0.45, z: 0.52, h: 0.85, slope: 0.8, sb: 1.4, rho: 0.9 },
      { x: 0.15, z: -0.46, h: 0.92, slope: 0.75, sl: 1.3, rho: 1.0 },
    ],
    ridges: [
      { a: [0.84, 0.45, 0.76], b: [0.8, -0.38, 0.72], slope: 1.0, rho: 0.45 },
      { a: [-0.84, 0.45, 0.72], b: [-0.8, -0.38, 0.68], slope: 1.0, rho: 0.45 },
      { a: [0.15, -0.44, 0.88], b: [-0.43, 0.5, 0.82], slope: 0.85, rho: 0.55 },
    ],
    grooves: [
      { pts: [[0.55, 0.05], [0.05, 0.05], [-0.55, 0.05]], depth: 0.4, width: 0.28 },
      { pts: [[0.0, 0.05], [-0.02, 0.92]], depth: 0.35, width: 0.26 },
    ],
    pits: [
      { x: 0.55, z: 0.05, depth: 0.25, width: 0.4 },
      { x: -0.55, z: 0.05, depth: 0.25, width: 0.4 },
    ],
    floor: 0.62,
    k: 0.6,
  });
  // Prominent mesiobuccal cervical ridge.
  b.capsule('add', [0.6 * A, 0.18 * H, b.zB(0.18) - 0.5], [-0.1 * A, 0.15 * H, b.zB(0.15) - 0.55], 0.75, 0.5, 0.6);
  const a0 = b.a0;
  const b0 = b.b0;
  b.multiRoot({
    trunk: 1.4,
    kRoot: 0.9,
    kBottom: 1.0,
    trunkTaper: 0.1,
    roots: [
      { name: 'MV', base: [0.45 * a0, -0.8, 0.4 * b0], apex: [1.25 * a0, -0.95 * L, 1.05 * b0], bend: [-0.6, -0.3], rx0: 0.8, rz0: 1.35, rxT: 0.42, rzT: 0.52, p: 1.0 },
      { name: 'DV', base: [-0.5 * a0, -0.8, 0.4 * b0], apex: [-1.2 * a0, -0.88 * L, 1.0 * b0], bend: [0.3, -0.3], rx0: 0.75, rz0: 1.0, rxT: 0.42, rzT: 0.48, p: 1.0 },
      { name: 'P', base: [0.1 * a0, -0.8, -0.45 * b0], apex: [0.1 * a0, -L, -1.35 * b0], bend: [0, 0.5], rx0: 1.0, rz0: 1.0, rxT: 0.5, rzT: 0.5, p: 1.0 },
    ],
  });
  b.pulp({
    canal: 0.28,
    chamber: 0.52,
    roof: 0.42,
    floor: -0.7,
    horns: [
      { x: 0.4, z: 0.42, h: 0.7, r: 0.45 },
      { x: -0.4, z: 0.44, h: 0.58, r: 0.38 },
      { x: 0.14, z: -0.38, h: 0.62, r: 0.42 },
    ],
  });
  b.cejM = 0.5;
  b.cejD = 0.4;
  b.enamel = { cej: 0.25, axial: 0.55, top: 0.95 };
}

function primaryLowerFirstMolar(b: ModelBuilder): void {
  const { A, H, L } = b;
  b.crown({
    xM: [[0.18, 0.8, 's'], [0.5, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']],
    xD: [[0.18, 0.8, 's'], [0.45, 1, 's'], [1, 0.84, 'a'], [1.3, 0.84, 'a']],
    zB: [[0.14, 1, 's'], [0.6, 0.84, 'a'], [1, 0.66, 'a'], [1.3, 0.66, 'a']],
    zL: [[0.4, 1, 's'], [0.8, 0.9, 'a'], [1, 0.76, 'a'], [1.3, 0.76, 'a']],
    buccalShare: 0.48,
    sq: [
      [0, 0.42],
      [1, 0.5],
    ],
    shear: -0.08,
    kTop: 0.6,
  });
  b.occlusal({
    cusps: [
      { x: 0.45, z: 0.45, h: 1, slope: 0.85, sb: 1.4, rho: 0.9 },
      { x: -0.45, z: 0.5, h: 0.82, slope: 0.8, sb: 1.4, rho: 0.9 },
      { x: 0.45, z: -0.45, h: 1.02, slope: 0.95, sl: 1.4, rho: 0.7 },
      { x: -0.45, z: -0.48, h: 0.85, slope: 0.85, sl: 1.4, rho: 0.8 },
    ],
    ridges: [
      { a: [0.45, 0.42, 0.97], b: [0.45, -0.42, 0.98], slope: 0.95, rho: 0.5 }, // transverse ridge MB–ML
      { a: [0.86, 0.38, 0.8], b: [0.84, -0.38, 0.8], slope: 1.0, rho: 0.45 }, // strong mesial marginal ridge
      { a: [-0.86, 0.38, 0.7], b: [-0.84, -0.38, 0.7], slope: 1.0, rho: 0.45 },
    ],
    grooves: [
      { pts: [[0.7, 0.0], [0.62, 0.0]], depth: 0.25, width: 0.25 },
      { pts: [[0.2, 0.0], [-0.65, 0.0]], depth: 0.45, width: 0.28 },
      { pts: [[-0.05, 0.0], [-0.05, 0.9]], depth: 0.35, width: 0.25 },
    ],
    pits: [
      { x: 0.68, z: 0, depth: 0.3, width: 0.35 },
      { x: 0.15, z: 0, depth: 0.35, width: 0.45 },
      { x: -0.62, z: 0, depth: 0.25, width: 0.4 },
    ],
    floor: 0.62,
    k: 0.6,
  });
  // Very prominent mesiobuccal cervical bulge.
  b.capsule('add', [0.62 * A, 0.18 * H, b.zB(0.18) - 0.45], [0.05 * A, 0.15 * H, b.zB(0.15) - 0.6], 0.85, 0.5, 0.65);
  const a0 = b.a0;
  const b0 = b.b0;
  b.multiRoot({
    trunk: 1.2,
    kRoot: 0.9,
    kBottom: 1.0,
    trunkTaper: 0.1,
    roots: [
      { name: 'M', base: [0.5 * a0, -0.7, 0], apex: [0.95 * a0, -L, 0], bend: [0.3, 0], rx0: 0.75, rz0: 0.7 * b0, rxT: 0.4, rzT: 0.7, p: 1.0 },
      { name: 'D', base: [-0.5 * a0, -0.7, 0], apex: [-1.0 * a0, -0.9 * L, 0], bend: [-0.2, 0], rx0: 0.75, rz0: 0.6 * b0, rxT: 0.4, rzT: 0.6, p: 1.0 },
    ],
  });
  b.pulp({
    canal: 0.28,
    chamber: 0.52,
    roof: 0.42,
    floor: -0.6,
    horns: [
      { x: 0.42, z: 0.38, h: 0.7, r: 0.45 },
      { x: -0.42, z: 0.42, h: 0.56, r: 0.36 },
      { x: 0.42, z: -0.38, h: 0.66, r: 0.42 },
      { x: -0.42, z: -0.4, h: 0.56, r: 0.36 },
    ],
  });
  b.cejM = 0.5;
  b.cejD = 0.4;
  b.enamel = { cej: 0.25, axial: 0.55, top: 0.95 };
}
