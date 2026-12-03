/**
 * Procedural 2D tooth silhouettes (facial / vestibular view) for the odontogram and small icons.
 *
 * Every shape is generated from the tooth's average dimensions in millimetres (crown height and width, cervical
 * width, root length), its root count and its type/kind, so the chart keeps real anatomical proportions:
 * shovel-shaped incisors, pointed canines, premolars with a buccal and a lingual cusp, molars with their visible
 * cusps, single / bifurcated / trifurcated roots, the pulp chamber with pulp horns, root canals and nerves.
 * Primary teeth get bulbous crowns, a pronounced cervical constriction, a large pulp and thin flared molar roots.
 *
 * Canonical orientation: millimetres, crown UP (−y), roots DOWN (+y), cemento-enamel junction (CEJ) at y = 0,
 * MESIAL towards +x. Callers mirror the drawing with flipX (mesial facing left) and flipY (crown pointing down,
 * i.e. upper teeth in a dental chart).
 */
import type { Tooth, ToothDimensions } from '../../types';

export type GlyphTooth = Pick<Tooth, 'type' | 'kind' | 'jaw' | 'dentition'> & {
  dimensions: Pick<ToothDimensions, 'crownHeight' | 'rootLength' | 'mesiodistal' | 'mesiodistalCervical'>;
  roots: { count: number };
};

export interface ToothGlyphShape {
  /** Crown outline (enamel). */
  crown: string;
  /** Lingual cusps peeking above / between the buccal ones (drawn behind the crown), or null. */
  crownBack: string | null;
  /** Visible root complex (cementum). */
  roots: string;
  /** Roots behind the visible ones (palatal root of upper molars / first premolars), or null. */
  rootsBack: string | null;
  /** Pulp chamber with pulp horns (filled). */
  chamber: string;
  /** Root-canal centre lines (stroked). */
  canals: string;
  /** Nerve fibres from the apex through the canals into the pulp horns (stroked, thin). */
  nerves: string;
  /** Cervical line (CEJ). */
  cej: string;
  /** Scale of the crown outline that gives the dentin core (about the CEJ centre). */
  dentinScale: { sx: number; sy: number };
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

interface RootSpec {
  /** x of the root's mesial / distal edge where it leaves the trunk (or the CEJ for single roots). */
  topM: number;
  topD: number;
  apexX: number;
  apexY: number;
  /** Width of the rounded apex. */
  apexW: number;
}

interface Ctx {
  w: number;
  hw: number;
  hwc: number;
  hc: number;
  hr: number;
  type: Tooth['type'];
  kind: Tooth['kind'];
  upper: boolean;
  primary: boolean;
  rootCount: number;
}

interface CrownParams {
  /** Height of the mesial / distal contact areas as a fraction of the crown height. */
  cm: number;
  cd: number;
  /** Apical dip of the cervical line at the centre of the facial surface (mm). */
  dip: number;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const P = (x: number, y: number) => `${r2(x)} ${r2(y)}`;

/**
 * Rounded "bumps" (cusps, pulp horns) from (x0, y0) to (x1, y1). `peaks` are the absolute y of each bump top;
 * consecutive bumps meet at `valley`. Control points sit close to the bump ends (`sharp`), which gives rounded
 * tops and V-shaped grooves.
 */
function bumps(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  peaks: readonly number[],
  weights: readonly number[],
  valley: number,
  sharp = 0.12,
): string {
  const total = weights.reduce((a, b) => a + b, 0);
  let d = '';
  let x = x0;
  let y = y0;
  peaks.forEach((peak, i) => {
    const span = (x1 - x0) * (weights[i] / total);
    const xe = x + span;
    const ye = i === peaks.length - 1 ? y1 : valley;
    // The midpoint of a cubic with both controls at height c is (y + 6c + ye) / 8 → solve for the peak.
    const c = (8 * peak - y - ye) / 6;
    d += `C ${P(x + span * sharp, c)} ${P(xe - span * sharp, c)} ${P(xe, ye)} `;
    x = xe;
    y = ye;
  });
  return d;
}

/** x centres of the bumps produced by `bumps(x0, x1, …, weights)`. */
function bumpCentres(x0: number, x1: number, weights: readonly number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let acc = 0;
  for (const wt of weights) {
    out.push(x0 + (x1 - x0) * ((acc + wt / 2) / total));
    acc += wt;
  }
  return out;
}

function crownParams(c: Ctx): CrownParams {
  switch (c.type) {
    case 'incisor':
      return {
        cm: c.primary ? 0.7 : 0.8,
        cd: c.primary ? 0.64 : c.upper && c.kind === 'lateral-incisor' ? 0.6 : 0.73,
        dip: c.primary ? 0.5 : 1.3,
      };
    case 'canine':
      return { cm: 0.66, cd: 0.52, dip: c.primary ? 0.45 : 1.1 };
    case 'premolar':
      return { cm: 0.62, cd: 0.58, dip: 0.8 };
    case 'molar':
      return { cm: 0.6, cd: 0.56, dip: c.primary ? 0.35 : 0.55 };
  }
}

/** Visible buccal cusps of molars, mesial → distal: relative heights and widths. */
function molarBuccalCusps(c: Ctx): { peaks: number[]; weights: number[] } {
  if (c.primary) {
    if (c.upper) return c.kind === 'first-molar' ? { peaks: [1, 0.92], weights: [1.3, 1] } : { peaks: [1, 0.97], weights: [1, 1] };
    // The lower second primary molar resembles the permanent lower first molar (MB, DB, D).
    return c.kind === 'first-molar' ? { peaks: [1, 0.92], weights: [1.35, 1] } : { peaks: [1, 0.98, 0.92], weights: [1, 1, 0.68] };
  }
  if (c.upper) return c.kind === 'third-molar' ? { peaks: [1, 0.9], weights: [1.25, 1] } : { peaks: [1, 0.97], weights: [1.05, 1] };
  // Lower first molar: mesiobuccal, distobuccal and the small distal cusp are all visible from the buccal side.
  return c.kind === 'first-molar' ? { peaks: [1, 0.98, 0.92], weights: [1, 1, 0.62] } : { peaks: [1, 0.97], weights: [1, 1] };
}

function occlusalOutline(c: Ctx, p: CrownParams): string {
  const { hw, hc, w } = c;
  switch (c.type) {
    case 'incisor': {
      const lateral = c.kind === 'lateral-incisor';
      // Corner radii: the disto-incisal angle of the upper lateral incisor is clearly rounded.
      const rM = c.primary ? 0.8 : c.upper ? (lateral ? 0.75 : 0.62) : 0.42;
      const rD = c.primary ? 1.0 : c.upper ? (lateral ? 1.9 : 1.25) : 0.55;
      const slope = c.upper && !c.primary ? 0.18 : 0.04;
      return (
        `C ${P(hw, -hc * (p.cm + (1 - p.cm) * 0.62))} ${P(hw - rM * 0.3, -hc)} ${P(hw - rM, -hc)} ` +
        `L ${P(-hw + rD, -hc + slope)} ` +
        `C ${P(-hw + rD * 0.28, -hc + slope)} ${P(-hw, -hc * (p.cd + (1 - p.cd) * 0.6))} ${P(-hw, -hc * p.cd)} `
      );
    }
    case 'canine': {
      // Permanent canines: cusp tip slightly mesial (shorter mesial ridge). Upper primary canine: the reverse.
      const tx = c.primary && c.upper ? -w * 0.07 : w * 0.05;
      const tr = w * 0.07;
      return (
        `C ${P(hw, -hc * (p.cm + 0.12))} ${P(tx + w * 0.2, -hc * 0.93)} ${P(tx + tr, -hc * 0.985)} ` +
        `Q ${P(tx, -hc * 1.015)} ${P(tx - tr, -hc * 0.985)} ` +
        `C ${P(tx - w * 0.26, -hc * 0.9)} ${P(-hw, -hc * (p.cd + 0.16))} ${P(-hw, -hc * p.cd)} `
      );
    }
    case 'premolar': {
      const tx = c.upper && c.kind === 'first-premolar' ? -w * 0.04 : 0;
      const tr = w * 0.13;
      return (
        `C ${P(hw, -hc * (p.cm + 0.12))} ${P(tx + w * 0.27, -hc * 0.9)} ${P(tx + tr, -hc * 0.975)} ` +
        `Q ${P(tx, -hc * 1.02)} ${P(tx - tr, -hc * 0.975)} ` +
        `C ${P(tx - w * 0.27, -hc * 0.9)} ${P(-hw, -hc * (p.cd + 0.12))} ${P(-hw, -hc * p.cd)} `
      );
    }
    case 'molar': {
      const { peaks, weights } = molarBuccalCusps(c);
      const x0 = hw * 0.94;
      const x1 = -hw * 0.94;
      const edge = -hc * 0.8;
      return (
        `C ${P(hw, -hc * (p.cm + 0.08))} ${P(hw * 0.995, -hc * 0.76)} ${P(x0, edge)} ` +
        bumps(x0, x1, edge, edge, peaks.map((k) => -hc * k), weights, -hc * 0.8, 0.1) +
        `C ${P(-hw * 0.995, -hc * 0.76)} ${P(-hw, -hc * (p.cd + 0.08))} ${P(-hw, -hc * p.cd)} `
      );
    }
  }
}

function crownOutline(c: Ctx, p: CrownParams): string {
  const { hw, hwc, hc } = c;
  const molar = c.type === 'molar';
  // Primary crowns bulge strongly right above the constricted cervix; permanent anterior crowns taper evenly
  // from the contact areas to the cervix; molars are bell-shaped.
  const flare = c.primary ? (molar ? 1.18 : 0.95) : molar ? 0.62 : 0.12;
  const ctlY = c.primary || molar ? -hc * 0.1 : -hc * 0.34;
  const ctl = hwc + (hw - hwc) * flare;
  const k = molar || c.primary ? 0.5 : 0.68;
  return (
    `M ${P(hwc, 0)} C ${P(ctl, ctlY)} ${P(hw, -hc * p.cm * k)} ${P(hw, -hc * p.cm)} ` +
    occlusalOutline(c, p) +
    `C ${P(-hw, -hc * p.cd * k)} ${P(-ctl, ctlY)} ${P(-hwc, 0)} ` +
    `Q ${P(0, p.dip * 2)} ${P(hwc, 0)} Z`
  );
}

/** Lingual cusps seen slightly from above, behind the buccal outline. */
function lingualCusps(c: Ctx): string | null {
  const { hw, hc } = c;
  let peaks: number[];
  let weights: number[];
  let x0 = hw * 0.78;
  let x1 = -hw * 0.82;
  switch (c.type) {
    case 'incisor':
    case 'canine':
      return null;
    case 'premolar':
      if (!c.upper && c.kind === 'first-premolar') return null; // tiny, non-functional lingual cusp
      if (!c.upper) {
        peaks = [0.92, 0.88]; // lower second premolar, three-cusp form: mesiolingual + distolingual
        weights = [1.1, 1];
      } else {
        peaks = [0.95];
        weights = [1];
        x0 = hw * 0.5;
        x1 = -hw * 0.92;
      }
      break;
    case 'molar':
      if (c.upper) {
        // Mesiolingual cusp: the largest cusp of the upper molars.
        peaks = c.rootCount < 3 || c.kind === 'third-molar' ? [0.96] : [1.02, 0.9];
        weights = peaks.length === 1 ? [1] : [1.35, 1];
      } else {
        // Lower molars: lingual cusps are higher than the buccal ones.
        peaks = [1.05, 1.03];
        weights = [1, 1];
      }
      if (c.primary) peaks = peaks.map((k) => k * 0.98);
      break;
  }
  const base = -hc * 0.55;
  const edge = -hc * 0.8;
  return `M ${P(x0, base)} L ${P(x0, edge)} ${bumps(x0, x1, edge, edge, peaks.map((k) => -hc * k), weights, -hc * 0.87)}L ${P(x1, base)} Z`;
}

function rootConfig(c: Ctx): { front: RootSpec[]; back: RootSpec[] | null; trunk: number } {
  const { hwc, hr, hw } = c;
  const single = (apexX: number, apexW: number, len = hr): RootSpec => ({
    topM: hwc * 0.97,
    topD: -hwc * 0.97,
    apexX,
    apexY: len,
    apexW,
  });

  if (c.primary) {
    if (c.type !== 'molar') return { front: [single(-0.15, 0.75)], back: null, trunk: 0 };
    // Thin, widely divergent roots that make room for the premolar germ.
    const flare = hw + 0.15;
    return {
      front: [
        { topM: hwc * 0.97, topD: hwc * 0.18, apexX: flare * 0.98, apexY: hr * 0.96, apexW: 0.9 },
        { topM: -hwc * 0.18, topD: -hwc * 0.97, apexX: -flare, apexY: hr * 0.92, apexW: 0.9 },
      ],
      back: c.upper || c.rootCount >= 3 ? [{ topM: hwc * 0.5, topD: -hwc * 0.5, apexX: -0.2, apexY: hr, apexW: 1.0 }] : null,
      trunk: 1.6,
    };
  }

  if (c.rootCount <= 1) {
    switch (c.type) {
      case 'incisor':
        return { front: [single(-0.25, c.upper ? 1.1 : 0.85)], back: null, trunk: 0 };
      case 'canine':
        return { front: [single(-0.35, 1.25)], back: null, trunk: 0 };
      case 'premolar':
        return { front: [single(-0.3, 1.0)], back: null, trunk: 0 };
      case 'molar':
        // Fused roots (often third molars): one broad conical root, inclined distally.
        return { front: [single(-hwc * 0.35, 2.4)], back: null, trunk: 0 };
    }
  }

  if (c.type !== 'molar') {
    // Two-rooted premolar (upper first premolar): buccal root in front, palatal root behind.
    return {
      front: [single(0.35, 0.95)],
      back: [{ topM: hwc * 0.6, topD: -hwc * 0.75, apexX: -hwc * 0.55, apexY: hr * 0.97, apexW: 0.95 }],
      trunk: 0,
    };
  }

  const close = c.kind !== 'first-molar'; // second / third molars: roots closer together, more distal
  if (c.rootCount >= 3) {
    // Upper molars: mesiobuccal + distobuccal roots in front, the long palatal root behind.
    return {
      front: [
        { topM: hwc * 0.97, topD: hwc * 0.12, apexX: hwc * (close ? 0.3 : 0.45), apexY: hr * 0.93, apexW: 1.45 },
        { topM: -hwc * 0.1, topD: -hwc * 0.97, apexX: -hwc * (close ? 0.48 : 0.62), apexY: hr * 0.86, apexW: 1.35 },
      ],
      back: [{ topM: hwc * 0.62, topD: -hwc * 0.62, apexX: -hwc * 0.08, apexY: hr, apexW: 1.9 }],
      trunk: close ? 4.6 : 4.0,
    };
  }
  // Lower molars: mesial root (curved distally) and distal root.
  return {
    front: [
      { topM: hwc * 0.97, topD: hwc * 0.14, apexX: hwc * (close ? 0.28 : 0.42), apexY: hr, apexW: 1.5 },
      { topM: -hwc * 0.12, topD: -hwc * 0.97, apexX: -hwc * (close ? 0.5 : 0.64), apexY: hr * 0.93, apexW: 1.4 },
    ],
    back: null,
    trunk: close ? 3.6 : 3.0,
  };
}

/** One closed outline for a root complex (trunk + roots, with rounded furcations and apices). */
function rootOutline(roots: readonly RootSpec[], trunk: number): string {
  const furc = 0.55;
  const top = -0.9; // start under the crown so there is no seam
  const first = roots[0];
  let d = `M ${P(first.topM, top)} L ${P(first.topM, 0)} `;
  roots.forEach((r, i) => {
    const last = i === roots.length - 1;
    const y0 = i === 0 ? 0 : trunk + furc;
    const yA = r.apexY - r.apexW * 0.55;
    const mx = r.apexX + r.apexW / 2;
    const dx = r.apexX - r.apexW / 2;
    d += `C ${P(r.topM, y0 + (yA - y0) * 0.42)} ${P(mx + (r.topM - mx) * 0.2, yA - (yA - y0) * 0.16)} ${P(mx, yA)} `;
    d += `Q ${P(r.apexX, r.apexY + r.apexW * 0.42)} ${P(dx, yA)} `;
    const yT = last ? 0 : trunk + furc;
    d += `C ${P(dx + (r.topD - dx) * 0.2, yA - (yA - yT) * 0.16)} ${P(r.topD, yT + (yA - yT) * 0.42)} ${P(r.topD, yT)} `;
    if (!last) {
      const next = roots[i + 1];
      d += `Q ${P((r.topD + next.topM) / 2, trunk - furc * 0.7)} ${P(next.topM, trunk + furc)} `;
    }
  });
  d += `L ${P(roots[roots.length - 1].topD, top)} Z`;
  return d;
}

function pulp(c: Ctx, cfg: ReturnType<typeof rootConfig>): { chamber: string; canals: string; nerves: string } {
  const { hc, hwc, primary, type } = c;
  const multi = cfg.front.length > 1;
  const hcw = hwc * (primary ? 0.5 : type === 'molar' ? 0.42 : 0.34);
  const roofY = -hc * (primary ? 0.42 : type === 'molar' ? 0.28 : type === 'incisor' ? 0.42 : 0.36);
  const hornY = -hc * (primary ? 0.6 : type === 'molar' ? 0.42 : type === 'incisor' ? 0.55 : 0.5);

  let horns: number[];
  let weights: number[];
  if (type === 'incisor') {
    horns = [hornY, hornY * 0.96]; // mesial and distal pulp horns under the incisal edge
    weights = [1, 1];
  } else if (type === 'molar') {
    const b = molarBuccalCusps(c);
    horns = b.peaks.map((k) => hornY * k);
    weights = b.weights;
  } else {
    horns = [hornY];
    weights = [1];
  }
  const hx0 = hcw * 0.9;
  const hx1 = -hcw * 0.9;
  const hornXs = bumpCentres(hx0, hx1, weights);
  const roof = bumps(hx0, hx1, roofY, roofY, horns, weights, roofY + (hornY - roofY) * 0.25, 0.2);

  let chamber: string;
  let canals = '';
  let nerves = '';
  const front = cfg.front;
  const backRoots = cfg.back ?? [];

  if (multi) {
    const floorY = Math.max(0.6, cfg.trunk * 0.45);
    chamber =
      `M ${P(hcw, floorY)} C ${P(hcw * 1.06, floorY * 0.3)} ${P(hcw, roofY * 0.5)} ${P(hx0, roofY)} ` +
      roof +
      `C ${P(-hcw, roofY * 0.5)} ${P(-hcw * 1.06, floorY * 0.3)} ${P(-hcw, floorY)} ` +
      `Q ${P(0, floorY + 0.9)} ${P(hcw, floorY)} Z`;
    for (const r of front) {
      const mid = (r.topM + r.topD) / 2;
      const ox = mid * 0.55;
      const end = `${P(r.apexX * 0.96, r.apexY - r.apexW * 0.75)}`;
      const ctl = P(mid, cfg.trunk + (r.apexY - cfg.trunk) * 0.35);
      canals += `M ${P(ox, floorY)} Q ${ctl} ${end} `;
      nerves += `M ${end} Q ${ctl} ${P(ox, floorY)} L ${P(0, floorY * 0.4)} `;
    }
  } else {
    const neck = 1.6;
    const nw = Math.max(0.35, hcw * 0.3);
    chamber =
      `M ${P(nw, neck)} C ${P(hcw, neck * 0.45)} ${P(hcw, roofY * 0.45)} ${P(hx0, roofY)} ` +
      roof +
      `C ${P(-hcw, roofY * 0.45)} ${P(-hcw, neck * 0.45)} ${P(-nw, neck)} Z`;
    for (const r of [...front, ...backRoots]) {
      const end = P(r.apexX * 0.95, r.apexY - r.apexW * 0.75);
      const ctl = P(r.apexX * 0.35, neck + (r.apexY - neck) * 0.5);
      canals += `M ${P(0, neck - 0.4)} Q ${ctl} ${end} `;
      nerves += `M ${end} Q ${ctl} ${P(0, neck - 0.4)} L ${P(0, 0)} `;
    }
  }
  // Fibres fanning out into every pulp horn (plexus of Raschkow region).
  const hub = multi ? Math.max(0.6, cfg.trunk * 0.45) * 0.4 : 0;
  hornXs.forEach((hx, i) => {
    nerves += `M ${P(0, hub)} Q ${P(hx * 0.4, roofY * 0.6)} ${P(hx * 0.92, horns[i] * 0.86)} `;
  });
  return { chamber, canals: canals.trim(), nerves: nerves.trim() };
}

function dentinScale(c: Ctx): { sx: number; sy: number } {
  const top = c.primary ? 1.0 : c.type === 'molar' ? 2.2 : c.type === 'incisor' ? 1.6 : 2.1;
  const side = c.primary ? 0.55 : 1.0;
  return { sx: r2(Math.max(0.3, (c.w - 2 * side) / c.w)), sy: r2(Math.max(0.3, (c.hc - top) / c.hc)) };
}

function build(t: GlyphTooth): ToothGlyphShape {
  const d = t.dimensions;
  const w = Math.max(3, d.mesiodistal);
  const c: Ctx = {
    w,
    hw: w / 2,
    hwc: Math.max(1.4, Math.min(d.mesiodistalCervical, w * 0.95)) / 2,
    hc: Math.max(3, d.crownHeight),
    hr: Math.max(4, d.rootLength),
    type: t.type,
    kind: t.kind,
    upper: t.jaw === 'upper',
    primary: t.dentition === 'primary',
    rootCount: Math.max(1, t.roots.count),
  };
  const p = crownParams(c);
  const cfg = rootConfig(c);
  const pp = pulp(c, cfg);
  const all = [...cfg.front, ...(cfg.back ?? [])];
  const minX = Math.min(-c.hw, ...all.map((r) => r.apexX - r.apexW / 2 - 0.25));
  const maxX = Math.max(c.hw, ...all.map((r) => r.apexX + r.apexW / 2 + 0.25));
  const maxY = Math.max(...all.map((r) => r.apexY + r.apexW * 0.05)) + 0.1;
  return {
    crown: crownOutline(c, p),
    crownBack: lingualCusps(c),
    roots: rootOutline(cfg.front, cfg.trunk),
    rootsBack: cfg.back ? cfg.back.map((r) => rootOutline([r], 0)).join(' ') : null,
    chamber: pp.chamber,
    canals: pp.canals,
    nerves: pp.nerves,
    cej: `M ${P(-c.hwc, 0)} Q ${P(0, p.dip * 2)} ${P(c.hwc, 0)}`,
    dentinScale: dentinScale(c),
    bounds: { minX: r2(minX), maxX: r2(maxX), minY: r2(-c.hc * 1.06), maxY: r2(maxY) },
  };
}

const cache = new Map<string, ToothGlyphShape>();

/** Memoized glyph geometry for a tooth (mirror-image teeth share the same shape). */
export function getToothGlyph(t: GlyphTooth): ToothGlyphShape {
  const d = t.dimensions;
  const key = `${t.dentition}|${t.jaw}|${t.kind}|${t.roots.count}|${d.mesiodistal}|${d.mesiodistalCervical}|${d.crownHeight}|${d.rootLength}`;
  let shape = cache.get(key);
  if (!shape) {
    shape = build(t);
    cache.set(key, shape);
  }
  return shape;
}

/** A typical permanent lower first molar — used as a placeholder silhouette before the data has loaded. */
export const FALLBACK_MOLAR: GlyphTooth = {
  type: 'molar',
  kind: 'first-molar',
  jaw: 'lower',
  dentition: 'permanent',
  dimensions: { crownHeight: 7.5, rootLength: 14, mesiodistal: 11, mesiodistalCervical: 9 },
  roots: { count: 2 },
};
