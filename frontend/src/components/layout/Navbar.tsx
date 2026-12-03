/**
 * Sticky top navigation (docs/SPEC.md §5.5): transparent over the hero, glass after scrolling, active link follows
 * the visible section, CTA, animated full-width mobile menu (Esc closes, focus returns to the toggle).
 * Also starts the global `.reveal` observer used by every section.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import Logo from './Logo';
import { cx } from '../ui/cx';
import { useScrollLock } from '../ui/scrollLock';
import { useRevealObserver } from '../ui/useReveal';
import { useSlidingIndicator, type IndicatorRect } from '../ui/useSlidingIndicator';
import './Navbar.css';

const LINKS = [
  { id: 'explorare', label: 'Explorează' },
  { id: 'anatomie', label: 'Anatomie' },
  { id: 'tipuri', label: 'Tipuri' },
  { id: 'numerotare', label: 'Numerotare' },
  { id: 'quiz', label: 'Quiz' },
] as const;

/** All page sections in document order (docs/SPEC.md §5.5). */
const SECTION_IDS = ['acasa', 'explorare', 'anatomie', 'tipuri', 'numerotare', 'curiozitati', 'quiz'] as const;

/** Id of the section crossing a thin band ~40% down the viewport. */
function useActiveSection(): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const current = SECTION_IDS.find((id) => visible.get(id));
        if (current) setActive(current);
      },
      { rootMargin: '-38% 0px -57% 0px', threshold: 0 },
    );
    const observed = new Set<Element>();
    // Sections are owned by other components; re-sync if one of them re-mounts its root element.
    const sync = () => {
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && !observed.has(el)) {
          io.observe(el);
          observed.add(el);
        }
      }
      for (const el of [...observed]) {
        if (!el.isConnected) {
          io.unobserve(el);
          observed.delete(el);
        }
      }
    };
    sync();
    const main = document.getElementById('main');
    const mo = main ? new MutationObserver(sync) : null;
    if (main && mo) mo.observe(main, { childList: true });
    return () => {
      io.disconnect();
      mo?.disconnect();
    };
  }, []);
  return active;
}

function useScrolled(threshold = 8): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > threshold);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [threshold]);
  return scrolled;
}

export default function Navbar() {
  useRevealObserver();
  const scrolled = useScrolled();
  const active = useActiveSection();
  const [menuOpen, setMenuOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const activeLink = LINKS.some((l) => l.id === active) ? active : null;
  const rect = useSlidingIndicator(trackRef, '[aria-current="true"]', [activeLink]);
  const lastRect = useRef<IndicatorRect | null>(null);
  if (rect) lastRect.current = rect;
  const pill = rect ?? lastRect.current;

  useScrollLock(menuOpen);

  // Esc closes the mobile menu; it also closes when the viewport grows past the mobile breakpoint.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
    };
    const mql = window.matchMedia('(min-width: 961px)');
    const onMql = () => mql.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    mql.addEventListener('change', onMql);
    return () => {
      document.removeEventListener('keydown', onKey);
      mql.removeEventListener('change', onMql);
    };
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
    <header className={cx('nav', scrolled && 'is-scrolled', menuOpen && 'is-open')}>
      <div className="container nav__inner">
        <Logo onClick={close} />

        <nav className="nav__links" aria-label="Navigare principală">
          <div ref={trackRef} className="nav__track">
            {pill && (
              <span
                className={cx('nav__pill', rect && 'is-visible')}
                aria-hidden="true"
                style={{ transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h }}
              />
            )}
            <ul className="nav__list">
              {LINKS.map((l) => (
                <li key={l.id}>
                  <a className="nav__link" href={`#${l.id}`} aria-current={activeLink === l.id ? 'true' : undefined}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="nav__actions">
          <a className="btn btn-primary btn-sm nav__cta" href="#explorare">
            Începe explorarea
            <ArrowRight size={15} aria-hidden="true" />
          </a>
          <button
            ref={burgerRef}
            type="button"
            className="nav__burger"
            aria-expanded={menuOpen}
            aria-controls="nav-menu"
            aria-label={menuOpen ? 'Închide meniul' : 'Deschide meniul'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="nav__burger-lines" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      <span className="nav__progress" aria-hidden="true" />

      <div id="nav-menu" className="nav__menu" data-open={menuOpen} inert={!menuOpen}>
        <nav aria-label="Navigare mobilă">
          <ul className="nav__menu-list">
            {LINKS.map((l, i) => (
              <li key={l.id} style={{ '--i': i } as CSSProperties}>
                <a
                  className="nav__menu-link"
                  href={`#${l.id}`}
                  aria-current={activeLink === l.id ? 'true' : undefined}
                  onClick={close}
                >
                  <span>{l.label}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="btn btn-primary btn-lg nav__menu-cta" href="#explorare" onClick={close}>
          Începe explorarea
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="nav__scrim" data-open={menuOpen} aria-hidden="true" onClick={close} />
    </header>
  );
}
