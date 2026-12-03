/**
 * Shared DTO types — the JSON contract between the ASP.NET Core backend and the frontend.
 * The backend serializes with camelCase property names and kebab-case-lower string enums.
 * See docs/SPEC.md §4. Do NOT rename fields without changing the backend too.
 *
 * NOTE: tsconfig uses `erasableSyntaxOnly`, so TypeScript `enum`s are not allowed — use string unions.
 */

export type Dentition = 'permanent' | 'primary';
export type Jaw = 'upper' | 'lower';
/** Patient's side (anatomical right/left), not the viewer's. */
export type Side = 'right' | 'left';
export type ToothType = 'incisor' | 'canine' | 'premolar' | 'molar';
export type ToothKind =
  | 'central-incisor'
  | 'lateral-incisor'
  | 'canine'
  | 'first-premolar'
  | 'second-premolar'
  | 'first-molar'
  | 'second-molar'
  | 'third-molar';

/** Anatomical layers, listed from the outermost (gingiva) to the innermost (nerves). */
export type LayerKey =
  | 'gingiva'
  | 'bone'
  | 'pdl'
  | 'cementum'
  | 'enamel'
  | 'dentin'
  | 'pulp'
  | 'vessels'
  | 'nerves';

/** hard = mineralized tooth tissue, soft = pulp/nerves/vessels, support = periodontium (gingiva, bone, PDL). */
export type LayerCategory = 'hard' | 'soft' | 'support';

export type NumberingSystem = 'fdi' | 'universal' | 'palmer';

/** Average dimensions in millimetres (Wheeler's Dental Anatomy style averages). */
export interface ToothDimensions {
  crownHeight: number;
  rootLength: number;
  totalLength: number;
  mesiodistal: number;
  mesiodistalCervical: number;
  buccolingual: number;
  buccolingualCervical: number;
}

export interface ToothRoots {
  /** Number of roots modelled (typical anatomy). */
  count: number;
  /** Romanian names of the roots, e.g. ["mezio-vestibulară", "disto-vestibulară", "palatinală"]. */
  names: string[];
  /** Typical canal count as display text, e.g. "3–4". */
  canals: string;
  /** Typical canal count as a number (most common case). */
  typicalCanals: number;
  description: string;
}

export interface ToothCusps {
  /** 0 for incisors (incisal edge instead of cusps). */
  count: number;
  names: string[];
  description: string;
}

/** Per-tooth specifics for a layer (e.g. enamel thickness on this tooth). */
export interface ToothLayerNote {
  layer: LayerKey;
  thickness?: string | null;
  note: string;
}

export interface Tooth {
  /** FDI two-digit number: 11–48 permanent, 51–85 primary. Unique id. */
  fdi: number;
  /** Universal (ADA) number: "1"–"32" permanent, "A"–"T" primary. */
  universal: string;
  /** Palmer notation, e.g. "1┘" (upper right), "└1" (upper left), "1┐" (lower right), "┌1" (lower left); letters A–E for primary. */
  palmer: string;
  dentition: Dentition;
  jaw: Jaw;
  side: Side;
  /** FDI quadrant 1–4 (permanent) or 5–8 (primary). */
  quadrant: number;
  /** Position in the quadrant counted from the midline: 1–8 permanent, 1–5 primary. */
  position: number;
  type: ToothType;
  kind: ToothKind;
  /** Full Romanian name, e.g. "Incisiv central superior drept". */
  name: string;
  /** Short Romanian name, e.g. "Incisiv central". */
  shortName: string;
  /** Popular name if any, e.g. "Măseaua de minte". */
  popularName?: string | null;
  description: string;
  functions: string[];
  /** Eruption age as display text, e.g. "7–8 ani" or "8–12 luni". */
  eruption: string;
  /** Age at root completion, e.g. "10 ani". */
  rootCompletion: string;
  /** Primary teeth only: age at which the tooth is shed, e.g. "6–7 ani". */
  exfoliation?: string | null;
  dimensions: ToothDimensions;
  roots: ToothRoots;
  cusps: ToothCusps;
  layerNotes: ToothLayerNote[];
  clinicalNotes: string[];
  funFact: string;
}

export interface ToothLayer {
  key: LayerKey;
  /** Romanian name, e.g. "Smalț". */
  name: string;
  /** Latin / scientific name, e.g. "Enamelum". */
  scientificName: string;
  category: LayerCategory;
  /** Hex colour used everywhere in the UI and 3D (must match frontend/src/three/palette.ts). */
  color: string;
  /** 1 = outermost (gingiva) … 9 = innermost (nerves). */
  order: number;
  shortDescription: string;
  description: string;
  composition: string;
  thickness: string;
  functions: string[];
  facts: string[];
}

export interface ToothTypeInfo {
  type: ToothType;
  /** e.g. "Incisiv" */
  name: string;
  /** e.g. "Incisivi" */
  pluralName: string;
  permanentCount: number;
  primaryCount: number;
  /** Main function, one short sentence. */
  function: string;
  description: string;
  /** Short description of the shape. */
  shape: string;
}

export interface OverviewStat {
  /** Display value, e.g. "32" or "96%". */
  value: string;
  label: string;
  detail: string;
}

export interface OverviewFact {
  title: string;
  text: string;
  /** Optional lucide icon name hint, e.g. "shield", "zap", "activity". */
  icon?: string | null;
}

export interface NumberingSystemInfo {
  key: NumberingSystem;
  name: string;
  description: string;
  /** Example for the upper right first molar, e.g. "16". */
  example: string;
}

export interface Overview {
  title: string;
  tagline: string;
  stats: OverviewStat[];
  toothTypes: ToothTypeInfo[];
  facts: OverviewFact[];
  numberingSystems: NumberingSystemInfo[];
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** e.g. "Anatomie", "Straturi", "Erupție", "Numerotare" */
  category: string;
  relatedFdi?: number | null;
  relatedLayer?: LayerKey | null;
}

export interface HealthInfo {
  status: string;
  version: string;
}
