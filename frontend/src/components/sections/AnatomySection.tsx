/**
 * AnatomySection (#anatomie) — "Straturile unui dinte": scrollytelling through the 9 anatomical layers.
 * A sticky 2D cross-section of tooth 46 highlights the layer whose card crosses the middle of the viewport.
 * docs/SPEC.md §5.5 item 4.
 */
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { ArrowUpRight, Box, Check, FlaskConical, ImageOff, Lightbulb, RefreshCw, Ruler } from 'lucide-react';
import { useAllTeeth, useLayers, useTooth } from '../../api/hooks';
import { store } from '../../state/store';
import { LAYER_COLORS } from '../../three/palette';
import type { LayerCategory, LayerKey, ToothLayer } from '../../types';
import { ErrorState, Reveal, SectionHead } from './sectionKit';
import { cx, GOTO_LAYER_EVENT, prefersReducedMotion, useMediaQuery } from './sectionHooks';
import './AnatomySection.css';

const ToothSection2D = lazy(() => import('../three/ToothSection2D'));

/** Lower right first molar: two well separated roots, large pulp chamber — the most didactic section. */
const FEATURED_FDI = 46;
const COMPACT_QUERY = '(max-width: 899px)';
/** Vertical position of the "reading line" that decides the active card (fraction of the viewport height). */
const LINE_DESKTOP = 0.5;
const LINE_COMPACT = 0.6;

const CATEGORY_LABELS: Record<LayerCategory, string> = {
  hard: 'Țesut dur',
  soft: 'Țesut moale',
  support: 'Țesut de susținere',
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const layerColor = (layer: ToothLayer) => layer.color || LAYER_COLORS[layer.key];

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

export default function AnatomySection() {
  const layersRes = useLayers();
  const teethRes = useAllTeeth();
  const tooth = useTooth(FEATURED_FDI);
  const compact = useMediaQuery(COMPACT_QUERY);

  const layers = useMemo(
    () => (layersRes.data ? [...layersRes.data].sort((a, b) => a.order - b.order) : undefined),
    [layersRes.data],
  );

  const [active, setActive] = useState<LayerKey>('gingiva');
  const cards = useRef(new Map<LayerKey, HTMLLIElement>());
  const panelRef = useRef<HTMLElement>(null);
  const lock = useRef(false);
  const unlockTimer = useRef(0);

  // The card crossing the reading line becomes the active layer.
  useEffect(() => {
    if (!layers || typeof IntersectionObserver === 'undefined') return;
    const line = compact ? LINE_COMPACT : LINE_DESKTOP;
    const io = new IntersectionObserver(
      (entries) => {
        if (lock.current) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const key = (entry.target as HTMLElement).dataset.layer as LayerKey | undefined;
          if (key) setActive(key);
        }
      },
      // A ~1%-tall band around the reading line.
      { rootMargin: `-${Math.round(line * 100) - 1}% 0px -${100 - Math.round(line * 100)}% 0px`, threshold: 0 },
    );
    cards.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [layers, compact]);

  useEffect(() => () => window.clearTimeout(unlockTimer.current), []);

  // Other sections (e.g. the quiz) can ask for a layer card.
  const goToRef = useRef<(key: LayerKey) => void>(() => {});
  useEffect(() => {
    const onRequest = (e: Event) => {
      const key = (e as CustomEvent<LayerKey>).detail;
      if (key) goToRef.current(key);
    };
    window.addEventListener(GOTO_LAYER_EVENT, onRequest);
    return () => window.removeEventListener(GOTO_LAYER_EVENT, onRequest);
  }, []);

  /** Scrolls a layer card onto the reading line (rail dots, clicks in the illustration, quiz links). */
  const goTo = useCallback(
    (key: LayerKey) => {
      const el = cards.current.get(key);
      if (!el) return;
      setActive(key);
      lock.current = true;
      window.clearTimeout(unlockTimer.current);
      const release = () => {
        lock.current = false;
        window.clearTimeout(unlockTimer.current);
        window.removeEventListener('scrollend', release);
      };
      window.addEventListener('scrollend', release, { once: true });
      unlockTimer.current = window.setTimeout(release, 1400);

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      const panelH = compact ? (panelRef.current?.offsetHeight ?? 0) + 8 : 0;
      const topInset = navH + panelH + 20;
      const lineY = vh * (compact ? LINE_COMPACT : LINE_DESKTOP);
      const desiredTop = Math.max(topInset, lineY - rect.height / 2);
      window.scrollTo({
        top: window.scrollY + rect.top - desiredTop,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
      el.focus({ preventScroll: true });
    },
    [compact],
  );
  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  const activeLayer = layers?.find((l) => l.key === active);
  const activeIndex = layers ? layers.findIndex((l) => l.key === active) : 0;

  let body: ReactNode;
  if (layers && layers.length > 0) {
    body = (
      <div className="anat__layout">
        <aside
          ref={panelRef}
          className="anat__panel glass"
          aria-label="Ilustrație: secțiune prin primul molar inferior"
          style={{ '--anat-active': activeLayer ? layerColor(activeLayer) : LAYER_COLORS.gingiva } as CSSVars}
        >
          <div className="anat__panel-head">
            <div className="anat__panel-titles">
              <p className="anat__kicker">Secțiune prin dinte</p>
              <p className="anat__tooth">
                {tooth?.name ?? 'Primul molar inferior drept'}
                <span className="badge">
                  FDI <strong>{FEATURED_FDI}</strong>
                </span>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm anat__open"
              onClick={() => store.selectTooth(FEATURED_FDI)}
              aria-label={`Deschide dintele ${FEATURED_FDI} în vizualizatorul 3D`}
            >
              <Box size={15} aria-hidden="true" />
              3D
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>

          <FitBox className="anat__stage">
            <SectionFigure
              tooth={tooth}
              teethError={teethRes.error}
              onRetry={teethRes.reload}
              highlight={active}
              compact={compact}
              onPickLayer={goTo}
            />
          </FitBox>

          <div className="anat__side">
            {activeLayer ? (
              <div className="anat__now">
                <span className="anat__now-swatch" aria-hidden="true" />
                <div className="anat__now-text">
                  <p className="anat__now-count">
                    Stratul <strong>{pad2(activeIndex + 1)}</strong>
                    <span aria-hidden="true"> / {pad2(layers.length)}</span>
                    <span className="visually-hidden"> din {layers.length}:</span>
                  </p>
                  <p className="anat__now-name">{activeLayer.name}</p>
                  <p className="anat__now-meta">
                    <span lang="la">{activeLayer.scientificName}</span> · {CATEGORY_LABELS[activeLayer.category]}
                  </p>
                </div>
              </div>
            ) : null}
            <LayerRail layers={layers} active={active} onPick={goTo} />
          </div>
        </aside>

        <ol className="anat__cards" aria-label="Straturile dintelui, din exterior spre interior">
          {layers.map((layer, i) => (
            <LayerCard
              key={layer.key}
              layer={layer}
              index={i}
              total={layers.length}
              active={layer.key === active}
              cardRef={(el) => {
                if (el) cards.current.set(layer.key, el);
                else cards.current.delete(layer.key);
              }}
            />
          ))}
          <li className="anat__outro">
            <Reveal className="anat__outro-inner">
              <span className="anat__outro-icon" aria-hidden="true">
                <Box size={22} />
              </span>
              <div className="anat__outro-text">
                <h3>Explorează straturile în 3D</h3>
                <p>
                  Deschide primul molar inferior în vizualizatorul 3D: secționează-l, pornește modul raze X și ascunde
                  pe rând fiecare strat, până la nervi.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => store.selectTooth(FEATURED_FDI)}>
                Deschide dintele {FEATURED_FDI}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </Reveal>
          </li>
        </ol>
      </div>
    );
  } else if (layersRes.error) {
    body = <ErrorState what="straturile dintelui" error={layersRes.error} onRetry={layersRes.reload} retrying={layersRes.loading} />;
  } else {
    body = <AnatomySkeleton />;
  }

  return (
    <section id="anatomie" className="section anat" aria-labelledby="anatomie-title">
      <div className="sx-ambient anat__ambient" aria-hidden="true" />
      <div className="container sx-rel">
        <SectionHead
          id="anatomie"
          eyebrow="Anatomie"
          title={
            <>
              Straturile <span className="gradient-text">unui dinte</span>
            </>
          }
          lead="Sub smalțul lucios se ascunde un organ viu, construit în straturi. Derulează pentru a parcurge cele nouă țesuturi ale primului molar inferior — de la gingia care îl îmbracă până la nervii din adâncul pulpei."
        />
        {body}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface SectionFigureProps {
  tooth: ReturnType<typeof useTooth>;
  teethError: Error | undefined;
  onRetry: () => void;
  highlight: LayerKey;
  compact: boolean;
  onPickLayer: (key: LayerKey) => void;
}

/** The lazily loaded ToothSection2D + its loading / error states. Clicking a region jumps to that layer's card. */
function SectionFigure({ tooth, teethError, onRetry, highlight, compact, onPickLayer }: SectionFigureProps) {
  const [attempt, setAttempt] = useState(0);

  if (!tooth) {
    if (teethError) return <FigureError compact={compact} onRetry={onRetry} />;
    return <div className="anat__figure-skeleton skeleton" aria-hidden="true" />;
  }

  return (
    <div
      className="anat__figure"
      onPointerDownCapture={() => {
        // ToothSection2D reports clicked regions through store.activeLayer (its contract).
        if (store.getState().activeLayer !== null) store.setActiveLayer(null);
      }}
      onClick={() => {
        const picked = store.getState().activeLayer;
        if (picked) onPickLayer(picked);
      }}
    >
      <FigureBoundary
        key={attempt}
        fallback={<FigureError compact={compact} onRetry={() => setAttempt((n) => n + 1)} />}
      >
        <Suspense fallback={<div className="anat__figure-skeleton skeleton" aria-hidden="true" />}>
          <ToothSection2D
            tooth={tooth}
            highlightLayer={highlight}
            useStoreLayers={false}
            showLabels={!compact}
            interactive={!compact}
            className="anat__section2d"
          />
        </Suspense>
      </FigureBoundary>
    </div>
  );
}

function FigureError({ compact, onRetry }: { compact: boolean; onRetry: () => void }) {
  return (
    <div className={cx('anat__figure-error', compact && 'is-compact')} role="alert">
      <ImageOff size={compact ? 18 : 26} aria-hidden="true" />
      {compact ? null : <p>Ilustrația nu a putut fi încărcată.</p>}
      <button type="button" className="btn btn-sm" onClick={onRetry} aria-label="Reîncearcă încărcarea ilustrației">
        <RefreshCw size={14} aria-hidden="true" />
        {compact ? null : 'Reîncearcă'}
      </button>
    </div>
  );
}

interface FigureBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

/** Keeps a failing illustration (chunk load error, WebGL/worker failure) from taking the whole page down. */
class FigureBoundary extends Component<FigureBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AnatomySection] ToothSection2D failed', error, info.componentStack);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/* ------------------------------------------------------------------------------------------------ */

/**
 * Sizes its child so that it fits inside the stage box (like object-fit: contain) while the child keeps its own
 * aspect ratio (ToothSection2D fills its parent's width and derives its height from the section's proportions).
 */
function FitBox({ className, children }: { className?: string; children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      const iw = inner.offsetWidth;
      const ih = inner.offsetHeight;
      if (!sw || !sh) return;
      // Clamp to sane proportions so content that reflows with width can't trigger a shrink feedback loop.
      const aspect = iw > 0 && ih > 0 ? Math.min(1.5, Math.max(0.5, iw / ih)) : 0.75;
      const next = Math.floor(Math.max(48, Math.min(sw, sh * aspect)));
      setWidth((prev) => (prev != null && Math.abs(prev - next) < 1 ? prev : next));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(schedule);
    ro.observe(stage);
    ro.observe(inner);
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={stageRef} className={className}>
      <div ref={innerRef} className="anat__fit" style={width != null ? { width } : undefined}>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface LayerRailProps {
  layers: ToothLayer[];
  active: LayerKey;
  onPick: (key: LayerKey) => void;
}

function LayerRail({ layers, active, onPick }: LayerRailProps) {
  const activeIndex = Math.max(0, layers.findIndex((l) => l.key === active));
  const progress = layers.length > 1 ? activeIndex / (layers.length - 1) : 0;
  return (
    <nav className="anat__rail" aria-label="Navigare prin straturi">
      <span className="anat__rail-track" aria-hidden="true">
        <span className="anat__rail-fill" style={{ '--p': progress } as CSSVars} />
      </span>
      <ol className="anat__rail-list">
        {layers.map((layer, i) => (
          <li key={layer.key}>
            <button
              type="button"
              className={cx('anat__dot', i < activeIndex && 'is-past', layer.key === active && 'is-active')}
              style={{ '--c': layerColor(layer) } as CSSVars}
              aria-current={layer.key === active ? 'step' : undefined}
              aria-label={`Stratul ${i + 1}: ${layer.name}`}
              title={layer.name}
              onClick={() => onPick(layer.key)}
            >
              <span className="anat__dot-core" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------------------------------------------ */

interface LayerCardProps {
  layer: ToothLayer;
  index: number;
  total: number;
  active: boolean;
  cardRef: (el: HTMLLIElement | null) => void;
}

function LayerCard({ layer, index, total, active, cardRef }: LayerCardProps) {
  const titleId = `strat-${layer.key}-titlu`;
  return (
    <li
      ref={cardRef}
      id={`strat-${layer.key}`}
      data-layer={layer.key}
      tabIndex={-1}
      className={cx('anat__card', active && 'is-active')}
      style={{ '--c': layerColor(layer) } as CSSVars}
    >
      <header className="anat__card-head">
        <span className="anat__swatch" aria-hidden="true" />
        <div className="anat__card-titles">
          <h3 id={titleId} className="anat__card-name">
            <span className="visually-hidden">
              Stratul {index + 1} din {total}:{' '}
            </span>
            {layer.name}
          </h3>
          <p className="anat__latin" lang="la">
            {layer.scientificName}
          </p>
        </div>
        <span className="anat__order" aria-hidden="true">
          {pad2(index + 1)}
        </span>
      </header>

      <span className={cx('anat__cat', `anat__cat--${layer.category}`)}>{CATEGORY_LABELS[layer.category]}</span>

      <p className="anat__short">{layer.shortDescription}</p>
      <p className="anat__desc">{layer.description}</p>

      <dl className="anat__meta">
        <div className="anat__meta-item">
          <dt>
            <FlaskConical size={14} aria-hidden="true" />
            Compoziție
          </dt>
          <dd>{layer.composition}</dd>
        </div>
        <div className="anat__meta-item">
          <dt>
            <Ruler size={14} aria-hidden="true" />
            Grosime
          </dt>
          <dd>{layer.thickness}</dd>
        </div>
      </dl>

      {layer.functions.length > 0 ? (
        <div className="anat__block">
          <h4 className="anat__block-title">Funcții</h4>
          <ul className="anat__fn">
            {layer.functions.map((fn) => (
              <li key={fn}>
                <span className="anat__fn-icon" aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
                {fn}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {layer.facts.length > 0 ? (
        <aside className="anat__facts" aria-label={`Curiozități: ${layer.name}`}>
          <p className="anat__facts-title">
            <Lightbulb size={15} aria-hidden="true" />
            Știai că?
          </p>
          <ul>
            {layer.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </aside>
      ) : null}
    </li>
  );
}

function AnatomySkeleton() {
  return (
    <div className="anat__layout" aria-busy="true" aria-label="Se încarcă straturile dintelui">
      <div className="anat__panel anat__panel--skeleton glass" aria-hidden="true">
        <div className="skeleton anat__sk-line" style={{ width: '55%' }} />
        <div className="skeleton anat__sk-figure" />
        <div className="skeleton anat__sk-line" style={{ width: '80%' }} />
      </div>
      <div className="anat__cards" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="anat__card anat__card--skeleton">
            <div className="skeleton anat__sk-line" style={{ width: '40%', height: 26 }} />
            <div className="skeleton anat__sk-line" style={{ width: '92%' }} />
            <div className="skeleton anat__sk-line" style={{ width: '86%' }} />
            <div className="skeleton anat__sk-line" style={{ width: '64%' }} />
          </div>
        ))}
      </div>
    </div>
  );
}
