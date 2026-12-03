/**
 * Single source of truth for anatomical colours on the frontend (3D materials, 2D section, UI chips).
 * The backend's /api/layers returns the same hex values (docs/SPEC.md §4.3).
 */
import type { LayerKey, LayerCategory, ToothType } from '../types';

/** Outermost → innermost. Also the default ordering of layer toggles in the UI. */
export const LAYER_KEYS: readonly LayerKey[] = [
  'gingiva',
  'bone',
  'pdl',
  'cementum',
  'enamel',
  'dentin',
  'pulp',
  'vessels',
  'nerves',
] as const;

export const LAYER_COLORS: Record<LayerKey, string> = {
  gingiva: '#e7848f',
  bone: '#d8c8ad',
  pdl: '#f4a7b9',
  cementum: '#cfae72',
  enamel: '#f4f0e6',
  dentin: '#e9c98b',
  pulp: '#ef6f7f',
  vessels: '#e5484d',
  nerves: '#ffd54a',
};

/** Romanian fallback labels (used before /api/layers has loaded). */
export const LAYER_LABELS: Record<LayerKey, string> = {
  gingiva: 'Gingie',
  bone: 'Os alveolar',
  pdl: 'Ligament parodontal',
  cementum: 'Cement',
  enamel: 'Smalț',
  dentin: 'Dentină',
  pulp: 'Pulpă dentară',
  vessels: 'Vase de sânge',
  nerves: 'Nervi',
};

export const LAYER_CATEGORY: Record<LayerKey, LayerCategory> = {
  gingiva: 'support',
  bone: 'support',
  pdl: 'support',
  cementum: 'hard',
  enamel: 'hard',
  dentin: 'hard',
  pulp: 'soft',
  vessels: 'soft',
  nerves: 'soft',
};

/** Periodontium (supporting structures around the tooth). */
export const SUPPORT_LAYERS: readonly LayerKey[] = ['gingiva', 'bone', 'pdl'];

/** The 'vessels' layer is drawn with two colours: arteries (oxygenated) and veins. */
export const ARTERY_COLOR = '#e5484d';
export const VEIN_COLOR = '#4c7bf3';

/** Base surface colours of whole teeth in the arch view. */
export const TOOTH_SURFACE_COLOR = {
  permanent: '#f3eee2',
  /** Primary (milk) teeth are whiter / slightly bluish. */
  primary: '#f7f7f3',
} as const;

export const GUM_COLOR = '#d9707f';

/** Accent colours per tooth type (filter chips, highlight tints, legend). */
export const TYPE_COLORS: Record<ToothType, string> = {
  incisor: '#5eead4',
  canine: '#c4b5fd',
  premolar: '#7dd3fc',
  molar: '#fbbf24',
};

/** Hover / selection highlight colour in 3D (matches CSS --accent). */
export const HIGHLIGHT_COLOR = '#5eead4';
