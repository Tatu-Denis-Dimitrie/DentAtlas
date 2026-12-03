import { useLayoutEffect, useState, type RefObject } from 'react';

export interface IndicatorRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Measures the active child of a container (matched by `activeSelector`) so a single decorative "thumb" can slide
 * between options (segmented controls, tabs, nav links). The container must be the offsetParent of the items
 * (`position: relative`). Re-measures on resize (fonts loading, wrapping) and whenever `deps` change.
 */
export function useSlidingIndicator<T extends HTMLElement>(
  containerRef: RefObject<T | null>,
  activeSelector: string,
  deps: readonly unknown[],
): IndicatorRect | null {
  const [rect, setRect] = useState<IndicatorRect | null>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector<HTMLElement>(activeSelector);
      if (!active || active.offsetWidth === 0) {
        setRect(null);
        return;
      }
      const next = { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight };
      setRect((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next,
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll(':scope > *, :scope > * > *').forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [containerRef, activeSelector, ...deps]);

  return rect;
}
