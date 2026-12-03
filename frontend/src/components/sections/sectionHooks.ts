/**
 * Small hooks and helpers shared by the educational sections (Anatomy, ToothTypes, Numbering, Facts, Quiz).
 * Kept inside components/sections/ on purpose (no dependency on components/ui).
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { LayerKey } from '../../types';

/** Joins truthy class names. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

const canMatch = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/** Subscribes to a CSS media query (SSR-safe, re-renders on change). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!canMatch()) return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => (canMatch() ? window.matchMedia(query).matches : false),
    () => false,
  );
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY);
}

/** Non-hook check, for event handlers. */
export function prefersReducedMotion(): boolean {
  return canMatch() && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Window event used to ask the Anatomy section to scroll to a layer card (detail = LayerKey). */
export const GOTO_LAYER_EVENT = 'dentatlas:goto-layer';

export function requestLayerCard(key: LayerKey): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<LayerKey>(GOTO_LAYER_EVENT, { detail: key }));
}

export interface InViewOptions {
  /** Stop observing after the first intersection (default true). */
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

/**
 * Tracks whether an element is in the viewport. Returns a callback ref and the flag.
 * Without IntersectionObserver support the element is reported as visible immediately.
 */
export function useInView<T extends Element = HTMLElement>({
  once = true,
  rootMargin = '0px 0px -8% 0px',
  threshold = 0,
}: InViewOptions = {}): [(el: T | null) => void, boolean] {
  const [el, setEl] = useState<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) io.disconnect();
          } else if (!once) {
            setInView(false);
          }
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [el, once, rootMargin, threshold]);

  return [setEl, inView];
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Animates 0 → 1 once `run` becomes true (requestAnimationFrame, ease-out).
 * Jumps straight to 1 when the user prefers reduced motion.
 */
export function useProgress(run: boolean, duration = 1600, delay = 0): number {
  const reduced = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (!run || started.current) return;
    started.current = true;
    if (reduced || duration <= 0) {
      setProgress(1);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now + delay;
      const t = Math.max(0, (now - t0) / duration);
      setProgress(easeOutExpo(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      // If unmounted mid-animation (or StrictMode re-runs the effect), allow a restart.
      started.current = false;
    };
  }, [run, reduced, duration, delay]);

  return progress;
}

/* ---------- Animated numeric values ("96%", "0,2 mm", "3–4", "10.000") ---------- */

export interface NumericToken {
  kind: 'num';
  value: number;
  decimals: number;
  decimalSep: ',' | '.';
  groupSep: '.' | ',' | ' ' | null;
}
export type ValueToken = { kind: 'text'; text: string } | NumericToken;

const NUM_RE = /\d+(?:[.,  ]\d+)*/g;

function parseNumber(raw: string): NumericToken {
  // Romanian style first: "10.000,5" (dot = thousands, comma = decimals), "0,2", "1 500".
  const hasComma = raw.includes(',');
  const hasDot = raw.includes('.');
  const hasSpace = /[  ]/.test(raw);
  let decimalSep: ',' | '.' = ',';
  let groupSep: NumericToken['groupSep'] = null;
  let intPart = raw;
  let fracPart = '';

  if (hasComma && hasDot) {
    const lastComma = raw.lastIndexOf(',');
    const lastDot = raw.lastIndexOf('.');
    decimalSep = lastComma > lastDot ? ',' : '.';
    groupSep = decimalSep === ',' ? '.' : ',';
  } else if (hasComma || hasDot) {
    const sep = hasComma ? ',' : '.';
    const groups = raw.split(sep);
    // "10.000" / "1,000,000" → grouping; "0,2" / "1.5" → decimals.
    const looksGrouped = groups.length > 2 || (groups.length === 2 && groups[1].length === 3 && sep === '.');
    if (looksGrouped) groupSep = sep;
    else decimalSep = sep;
  }
  if (hasSpace) groupSep = groupSep ?? ' ';

  const lastDec = raw.lastIndexOf(decimalSep);
  if (lastDec >= 0 && groupSep !== decimalSep) {
    intPart = raw.slice(0, lastDec);
    fracPart = raw.slice(lastDec + 1);
  }
  const digitsOnly = (s: string) => s.replace(/[^\d]/g, '');
  const value = Number(`${digitsOnly(intPart) || '0'}${fracPart ? `.${digitsOnly(fracPart)}` : ''}`);
  return { kind: 'num', value, decimals: fracPart ? digitsOnly(fracPart).length : 0, decimalSep, groupSep };
}

/** Splits a display value into text and numeric tokens: "0,2 mm" → [num 0.2, text " mm"]. */
export function tokenizeValue(value: string): ValueToken[] {
  const tokens: ValueToken[] = [];
  let last = 0;
  for (const m of value.matchAll(NUM_RE)) {
    const start = m.index ?? 0;
    const raw = m[0].trimEnd();
    if (start > last) tokens.push({ kind: 'text', text: value.slice(last, start) });
    tokens.push(parseNumber(raw));
    last = start + raw.length;
  }
  if (last < value.length) tokens.push({ kind: 'text', text: value.slice(last) });
  return tokens;
}

/** Formats a numeric token at a given value, preserving the original decimals and separators. */
export function formatToken(token: NumericToken, value: number): string {
  const fixed = value.toFixed(token.decimals);
  const [int, frac] = fixed.split('.');
  const grouped = token.groupSep ? int.replace(/\B(?=(\d{3})+(?!\d))/g, token.groupSep) : int;
  return frac ? `${grouped}${token.decimalSep}${frac}` : grouped;
}
