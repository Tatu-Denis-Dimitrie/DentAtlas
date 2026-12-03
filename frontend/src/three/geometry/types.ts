/**
 * Public types of the procedural tooth geometry engine (docs/SPEC.md §6.2).
 * Everything here is re-exported by `./index.ts`, the only module other code should import.
 *
 * Coordinate convention (SPEC §6.1): millimetres, origin at the centre of the cross-section at the
 * cemento-enamel junction (CEJ) level of the facial surface, +Y occlusal/incisal, +X mesial, +Z buccal/labial.
 */
import type { Dentition, Jaw, LayerKey, ToothDimensions, ToothKind, ToothType } from '../../types';

/** Everything the engine needs to build one tooth shape (derived from an API `Tooth` with `toShapeInput`). */
export interface ToothShapeInput {
  /** Cache key, e.g. `"permanent-upper-first-molar"`. Mirror-image teeth (left/right) share the same key. */
  key: string;
  dentition: Dentition;
  jaw: Jaw;
  type: ToothType;
  kind: ToothKind;
  /** Average dimensions in mm; they drive every proportion of the model. */
  dimensions: ToothDimensions;
  /** Number of roots to model (typical anatomy; e.g. 3 for upper molars). */
  rootCount: number;
  /** Number of cusps (0 for incisors). Selects anatomical variants (e.g. 3-cusp lower second premolar). */
  cuspCount: number;
}

/**
 * Indexed triangle mesh in the tooth's local space (mm). Triangles are counter-clockwise seen from outside,
 * normals are unit length and smooth (from the field gradient). Buffers may be shared between callers through
 * the engine caches: treat them as immutable (copy before modifying).
 */
export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

/** Axis-aligned box `{ min: [x, y, z], max: [x, y, z] }` in mm. */
export interface Box3Like {
  min: [number, number, number];
  max: [number, number, number];
}

/** Anatomical reference heights of a tooth (local space, mm). */
export interface ToothLandmarks {
  /** Always 0 (the facial CEJ defines the origin). */
  cejY: number;
  /** Highest cusp tip / incisal edge. */
  crownTipY: number;
  /** Apex of the longest root (negative). */
  apexY: number;
  /** Alveolar bone crest on the facial side (≈ cejY − 1.5 mm for permanent teeth). */
  boneCrestY: number;
  /** Bounding box of the tooth itself (without supporting structures). */
  bounds: Box3Like;
}

/** Outer surface of the whole tooth (enamel + cementum), used by the arch scene. */
export interface ToothSurfaceResult extends ToothLandmarks {
  mesh: MeshData;
}

/** Layers that are meshed as closed solids (vessels and nerves are polylines instead). */
export type SolidLayerKey = 'gingiva' | 'bone' | 'pdl' | 'cementum' | 'enamel' | 'dentin' | 'pulp';

/** Centre line of a tube (nerve, artery, vein): consecutive xyz triplets in mm, local space. */
export interface Polyline {
  points: Float32Array;
  radius: number;
}

/** Section plane: the region where `dot(normal, p) > offset` is REMOVED. `normal` is unit length. */
export interface CutPlane {
  normal: [number, number, number];
  offset: number;
}

/** Layered model for the detail viewer. */
export interface LayeredToothResult extends ToothLandmarks {
  /** Closed solids; with a cut they are capped with flat faces on the section plane. Missing keys = empty. */
  solids: Partial<Record<SolidLayerKey, MeshData>>;
  nerves: Polyline[];
  arteries: Polyline[];
  veins: Polyline[];
  /** Label anchor points in/on each layer (on the cut face when a cut is given), local space. */
  anchors: Partial<Record<LayerKey, [number, number, number]>>;
}

/** Pixel classes of `sampleSection`, in label-index order. */
export const SECTION_CLASSES = [
  'background',
  'gingiva',
  'bone',
  'pdl',
  'cementum',
  'enamel',
  'dentin',
  'pulp',
  'artery',
  'vein',
  'nerve',
] as const;

/** One of `SECTION_CLASSES`. */
export type SectionClass = (typeof SECTION_CLASSES)[number];

/** A 2D anatomical section classified per pixel (for the ToothSection2D illustration). */
export interface SectionSample {
  width: number;
  height: number;
  /** Index into SECTION_CLASSES for every pixel, row by row from the top. */
  labels: Uint8Array;
  /** Distance (mm) from each pixel to the boundary of its own region — for shading / textures. */
  depth: Float32Array;
  /** Millimetres per pixel (isotropic). */
  mmPerPx: number;
  plane: 'buccolingual' | 'mesiodistal';
  /** Romanian side labels, e.g. "Vestibular" / "Lingual" or "Mezial" / "Distal". */
  axisLabels: { left: string; right: string };
  /** Pixel coordinates [x, y] of a point well inside each present class (for label leader lines). */
  anchors: Partial<Record<SectionClass, [number, number]>>;
}
