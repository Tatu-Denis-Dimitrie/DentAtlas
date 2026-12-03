/**
 * Scroll-reveal for `.reveal` elements (styles/base.css): adds `.is-visible` the first time an element enters
 * the viewport.
 *
 * The observer is global and reference-counted: while at least one component uses `useReveal()` /
 * `useRevealObserver()` (the Navbar always does), EVERY `.reveal` element in the document is handled —
 * including elements rendered later (MutationObserver). If React later rewrites an element's className
 * (dropping `.is-visible`), the class is restored so revealed content never disappears again.
 * With prefers-reduced-motion, elements are shown immediately.
 *
 * @example
 *   const ref = useReveal<HTMLDivElement>();
 *   return <div ref={ref} className="card reveal" style={{ '--reveal-delay': '120ms' } as CSSProperties} />;
 */
import { useEffect, useRef } from 'react';

const REVEAL = 'reveal';
const VISIBLE = 'is-visible';

let users = 0;
let io: IntersectionObserver | null = null;
let mo: MutationObserver | null = null;
const revealed = new WeakSet<Element>();

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function show(el: Element): void {
  revealed.add(el);
  if (!el.classList.contains(VISIBLE)) el.classList.add(VISIBLE);
  io?.unobserve(el);
}

function track(el: Element): void {
  if (!el.classList.contains(REVEAL)) return;
  if (revealed.has(el) || el.classList.contains(VISIBLE)) {
    show(el);
    return;
  }
  if (!io || reducedMotion()) {
    show(el);
    return;
  }
  io.observe(el);
}

function scan(root: Element): void {
  track(root);
  root.querySelectorAll(`.${REVEAL}`).forEach(track);
}

function start(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) show(e.target);
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0 },
    );
  }
  scan(document.body);
  mo = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') {
        r.addedNodes.forEach((n) => {
          if (n instanceof Element) scan(n);
        });
      } else if (r.target instanceof Element) {
        track(r.target);
      }
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
}

function stop(): void {
  io?.disconnect();
  mo?.disconnect();
  io = null;
  mo = null;
}

/** Starts the global reveal observer for the lifetime of the calling component. */
export function useRevealObserver(): void {
  useEffect(() => {
    users++;
    if (users === 1) start();
    return () => {
      users--;
      if (users === 0) stop();
    };
  }, []);
}

/**
 * Returns a ref; the referenced element (if it has `.reveal`) and its `.reveal` descendants are revealed on
 * scroll. Also keeps the global observer alive while mounted.
 */
export function useReveal<T extends Element = HTMLElement>() {
  const ref = useRef<T | null>(null);
  useRevealObserver();
  useEffect(() => {
    if (ref.current) scan(ref.current);
  }, []);
  return ref;
}
