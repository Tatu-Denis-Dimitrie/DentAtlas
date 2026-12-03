/**
 * Reference-counted page scroll lock. Several overlays (mobile menu, tooth drawer) can lock at the same time;
 * the page scrolls again only when the last one releases. Adds `body.no-scroll` (styles/base.css) and sets
 * `--scrollbar-gap` so fixed/sticky elements can compensate for the vanished scrollbar.
 */
import { useEffect } from 'react';

let locks = 0;

export function lockScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (locks === 0) {
    const gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.documentElement.style.setProperty('--scrollbar-gap', `${gap}px`);
    document.body.classList.add('no-scroll');
  }
  locks++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      document.body.classList.remove('no-scroll');
      document.documentElement.style.removeProperty('--scrollbar-gap');
    }
  };
}

/** Locks page scrolling while `active` is true. */
export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    return lockScroll();
  }, [active]);
}
