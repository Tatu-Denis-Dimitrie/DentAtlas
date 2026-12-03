/**
 * Tiny global store (no dependencies) shared by all UI and 3D components.
 * Read with `useAppStore(selector)`, write with the `store.*` actions.
 *
 * Rules (docs/SPEC.md §5.2):
 *  - Selectors should return primitives or existing sub-objects of the state (e.g. `s => s.viewer`).
 *    If you build a new object/array in a selector, pass `shallowEqual` as the second argument.
 *  - Never mutate state objects; always go through the actions / setState.
 */
import { useRef, useSyncExternalStore } from 'react';
import type { Dentition, LayerKey, NumberingSystem, ToothType } from '../types';
import { LAYER_KEYS } from '../three/palette';

/** Camera presets of the arch explorer. */
export type ArchViewPreset = 'front' | 'upper' | 'lower' | 'right' | 'left';
/** Cut-away plane of the tooth detail viewer: none, a bucco-lingual section (plane ⟂ mesiodistal axis) or a mesio-distal section. */
export type CutMode = 'none' | 'buccolingual' | 'mesiodistal';

export interface ExplorerState {
  /** Show the gingiva (gums) around the arches. */
  showGums: boolean;
  /** Show floating tooth-number labels (in the active numbering system). */
  showLabels: boolean;
  /** Mouth opening: 0 = closed bite, 1 = fully open. */
  jawOpen: number;
  /** Requested camera preset; `viewNonce` increments on every request so re-selecting the same preset re-triggers it. */
  view: ArchViewPreset;
  viewNonce: number;
}

export interface ViewerState {
  /** X-ray look: hard tissues become translucent so pulp, nerves and vessels glow through. */
  xray: boolean;
  cut: CutMode;
  /** Position of the cut plane, -1 … 1 (0 = through the middle of the tooth). */
  cutOffset: number;
  autoRotate: boolean;
}

export interface AppState {
  dentition: Dentition;
  numbering: NumberingSystem;
  /** FDI number of the tooth whose detail drawer is open, or null. */
  selectedFdi: number | null;
  /** FDI number of the tooth under the pointer (arch, odontogram…), or null. */
  hoveredFdi: number | null;
  /** Highlights one tooth type in the explorer and odontogram ('all' = no filter). */
  typeFilter: ToothType | 'all';
  explorer: ExplorerState;
  /** Visibility of each anatomical layer in the detail viewer and 2D section. */
  layers: Record<LayerKey, boolean>;
  /** Layer currently highlighted (hovered in a list, scrollytelling, hovered in 3D). */
  activeLayer: LayerKey | null;
  viewer: ViewerState;
}

const allLayers = (visible: boolean): Record<LayerKey, boolean> =>
  Object.fromEntries(LAYER_KEYS.map((k) => [k, visible])) as Record<LayerKey, boolean>;

export const initialState: AppState = {
  dentition: 'permanent',
  numbering: 'fdi',
  selectedFdi: null,
  hoveredFdi: null,
  typeFilter: 'all',
  explorer: { showGums: true, showLabels: false, jawOpen: 0.18, view: 'front', viewNonce: 0 },
  layers: allLayers(true),
  activeLayer: null,
  viewer: { xray: false, cut: 'buccolingual', cutOffset: 0, autoRotate: true },
};

type Listener = () => void;
let state: AppState = initialState;
const listeners = new Set<Listener>();

function getState(): AppState {
  return state;
}

function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch;
  let changed = false;
  for (const key of Object.keys(next) as (keyof AppState)[]) {
    if (!Object.is(next[key], state[key])) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const store = {
  getState,
  setState,
  subscribe,

  setDentition(dentition: Dentition) {
    if (dentition === state.dentition) return;
    setState({ dentition, selectedFdi: null, hoveredFdi: null });
  },
  setNumbering(numbering: NumberingSystem) {
    setState({ numbering });
  },
  /** Opens (fdi) or closes (null) the tooth detail drawer. Switches dentition automatically for primary/permanent FDI numbers. */
  selectTooth(fdi: number | null) {
    if (fdi == null) {
      setState({ selectedFdi: null });
      return;
    }
    const dentition: Dentition = Math.floor(fdi / 10) >= 5 ? 'primary' : 'permanent';
    setState({ selectedFdi: fdi, dentition, activeLayer: null });
  },
  hoverTooth(fdi: number | null) {
    setState({ hoveredFdi: fdi });
  },
  setTypeFilter(typeFilter: ToothType | 'all') {
    setState({ typeFilter });
  },
  setExplorer(patch: Partial<Omit<ExplorerState, 'viewNonce'>>) {
    const merged = { ...state.explorer, ...patch };
    if (patch.jawOpen != null) merged.jawOpen = clamp(patch.jawOpen, 0, 1);
    setState({ explorer: merged });
  },
  /** Requests a camera preset in the arch explorer (re-triggers even if it is already the current one). */
  setView(view: ArchViewPreset) {
    setState((s) => ({ explorer: { ...s.explorer, view, viewNonce: s.explorer.viewNonce + 1 } }));
  },
  setLayer(key: LayerKey, visible: boolean) {
    if (state.layers[key] === visible) return;
    setState((s) => ({ layers: { ...s.layers, [key]: visible } }));
  },
  toggleLayer(key: LayerKey) {
    setState((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } }));
  },
  setAllLayers(visible: boolean) {
    setState({ layers: allLayers(visible) });
  },
  /** Shows exactly the given layers and hides all the others. */
  showOnlyLayers(keys: readonly LayerKey[]) {
    const set = new Set(keys);
    setState({ layers: Object.fromEntries(LAYER_KEYS.map((k) => [k, set.has(k)])) as Record<LayerKey, boolean> });
  },
  resetLayers() {
    setState({ layers: allLayers(true), activeLayer: null });
  },
  setActiveLayer(activeLayer: LayerKey | null) {
    setState({ activeLayer });
  },
  setViewer(patch: Partial<ViewerState>) {
    const merged = { ...state.viewer, ...patch };
    if (patch.cutOffset != null) merged.cutOffset = clamp(patch.cutOffset, -1, 1);
    setState({ viewer: merged });
  },
  resetViewer() {
    setState({ viewer: initialState.viewer });
  },
};

export type Store = typeof store;

/** Shallow equality for objects/arrays built inside selectors. */
export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (!Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false;
  }
  return true;
}

/**
 * Subscribe a component to a slice of the store.
 * @example const selected = useAppStore((s) => s.selectedFdi);
 * @example const { xray, cut } = useAppStore((s) => s.viewer);
 */
export function useAppStore<T>(selector: (s: AppState) => T, isEqual: (a: T, b: T) => boolean = Object.is): T {
  const cache = useRef<{ state: AppState; selector: (s: AppState) => T; value: T } | null>(null);
  const getSnapshot = (): T => {
    const s = getState();
    const c = cache.current;
    if (c && c.state === s && c.selector === selector) return c.value;
    const value = selector(s);
    if (c && isEqual(c.value, value)) {
      cache.current = { state: s, selector, value: c.value };
      return c.value;
    }
    cache.current = { state: s, selector, value };
    return value;
  };
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Keeps `?tooth=<fdi>` in the URL in sync with the selected tooth (deep links), without touching the #hash
 * (which is used for section anchors). Call once from main.tsx.
 */
export function initUrlSync(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const fromUrl = Number(params.get('tooth'));
  if (Number.isInteger(fromUrl) && fromUrl >= 11 && fromUrl <= 85 && fromUrl % 10 >= 1) {
    store.selectTooth(fromUrl);
  }
  let last = state.selectedFdi;
  subscribe(() => {
    if (state.selectedFdi === last) return;
    last = state.selectedFdi;
    const url = new URL(window.location.href);
    if (last == null) url.searchParams.delete('tooth');
    else url.searchParams.set('tooth', String(last));
    window.history.replaceState(window.history.state, '', url);
  });
}

// Debug / automation hook (used by scripts/shot.mjs): window.__dental.store.selectTooth(16)
if (typeof window !== 'undefined') {
  (window as unknown as { __dental: { store: Store } }).__dental = { store };
}
