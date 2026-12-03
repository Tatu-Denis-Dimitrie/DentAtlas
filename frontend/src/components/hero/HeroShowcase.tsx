import { Suspense, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { LayerKey, Tooth } from '../../types';
import { LAYER_COLORS, LAYER_LABELS } from '../../three/palette';
import { NUMBERING_LABELS, toothNumber } from '../../lib/teeth';
import { store, useAppStore } from '../../state/store';
import { cx } from '../ui/cx';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { LazyToothViewer3D, preloadDrawerChunks } from '../ui/lazy3d';
import { usePrefersReducedMotion } from '../ui/useMediaQuery';
import ToothGlyph from '../explorer/ToothGlyph';
import { FALLBACK_MOLAR } from '../explorer/glyphGeometry';

interface Chip {
  key: LayerKey;
  label: string;
  /** Anchor of the chip (where its leader line starts), in % of the stage. */
  ax: number;
  ay: number;
  /** Point on the tooth the chip refers to, in % of the stage. */
  tx: number;
  ty: number;
  side: 'left' | 'right';
}

const CHIPS: readonly Chip[] = [
  { key: 'enamel', label: LAYER_LABELS.enamel, ax: 24, ay: 21, tx: 42, ty: 30, side: 'left' },
  { key: 'dentin', label: LAYER_LABELS.dentin, ax: 18, ay: 47, tx: 41, ty: 43, side: 'left' },
  { key: 'pulp', label: 'Pulp', ax: 77, ay: 33, tx: 54, ty: 39, side: 'right' },
  { key: 'nerves', label: LAYER_LABELS.nerves, ax: 80, ay: 66, tx: 55, ty: 63, side: 'right' },
];

function Placeholder({ tooth, loading }: { tooth?: Tooth; loading: boolean }) {
  return (
    <div className={cx('showcase__placeholder', loading && 'is-loading')}>
      <ToothGlyph tooth={tooth ?? FALLBACK_MOLAR} className="showcase__glyph is-lit" pad={1.2} />
      {loading && <span className="showcase__loading">Loading the 3D model…</span>}
    </div>
  );
}

export interface HeroShowcaseProps {
  /** FDI number of the showcased tooth (opened in the drawer by "View in detail"). */
  fdi: number;
  /** The tooth data, once loaded. */
  tooth: Tooth | undefined;
  /** The teeth request failed: show the static silhouette without a loading label. */
  failed: boolean;
  style?: CSSProperties;
}

export default function HeroShowcase({ fdi, tooth, failed, style }: HeroShowcaseProps) {
  const numbering = useAppStore((s) => s.numbering);
  const reduced = usePrefersReducedMotion();
  const name = tooth?.name ?? 'Lower left first molar';
  const number = tooth ? `${NUMBERING_LABELS[numbering].short} ${toothNumber(tooth, numbering)}` : `FDI ${fdi}`;

  return (
    <div className="showcase hero__in" style={style}>
      <div
        className="showcase__stage"
        role="img"
        aria-label={`3D model of the ${name.toLowerCase()}, with translucent enamel and dentin and highlighted pulp and nerves`}
      >
        <div className="showcase__halo" aria-hidden="true" />
        <svg className="showcase__orbits" viewBox="0 0 400 400" aria-hidden="true">
          <defs>
            <linearGradient id="showcase-orbit" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#5eead4" stopOpacity="0" />
              <stop offset="0.5" stopColor="#5eead4" stopOpacity="0.55" />
              <stop offset="1" stopColor="#a78bfa" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle className="showcase__orbit showcase__orbit--dash" cx="200" cy="200" r="168" />
          <circle className="showcase__orbit showcase__orbit--faint" cx="200" cy="200" r="196" />
          <g className="showcase__spin">
            <g transform="rotate(-10 200 214)">
              {/* ellipse cx=200 cy=214 rx=186 ry=58 as a path, so the comet can follow it (mpath needs a <path>) */}
              <path
                id="showcase-path"
                className="showcase__orbit showcase__orbit--glow"
                d="M14 214a186 58 0 1 0 372 0a186 58 0 1 0 -372 0"
                stroke="url(#showcase-orbit)"
              />
              {!reduced && (
                <circle className="showcase__comet" r="3.2">
                  <animateMotion dur="16s" repeatCount="indefinite">
                    <mpath href="#showcase-path" />
                  </animateMotion>
                </circle>
              )}
            </g>
          </g>
          <ellipse className="showcase__orbit" cx="200" cy="226" rx="150" ry="40" transform="rotate(12 200 226)" />
        </svg>
        <div className="showcase__floor" aria-hidden="true" />

        <div className="showcase__viewer">
          {tooth ? (
            <ErrorBoundary resetKeys={[tooth.fdi]} fallback={() => <Placeholder tooth={tooth} loading={false} />}>
              <Suspense fallback={<Placeholder tooth={tooth} loading />}>
                <LazyToothViewer3D tooth={tooth} mode="showcase" />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <Placeholder loading={!failed} />
          )}
        </div>

        <div className="showcase__scan" aria-hidden="true" />

        <svg className="showcase__leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {CHIPS.map((c) => (
            <line key={c.key} x1={c.ax} y1={c.ay} x2={c.tx} y2={c.ty} />
          ))}
        </svg>
        {CHIPS.map((c, i) => (
          <span
            key={`dot-${c.key}`}
            className="showcase__dot"
            aria-hidden="true"
            style={{ left: `${c.tx}%`, top: `${c.ty}%`, '--c': LAYER_COLORS[c.key], '--fd': `${i * -1.7}s` } as CSSProperties}
          />
        ))}
        {CHIPS.map((c, i) => (
          <span
            key={c.key}
            className={cx('showcase__chip', `showcase__chip--${c.side}`)}
            aria-hidden="true"
            style={{ left: `${c.ax}%`, top: `${c.ay}%`, '--c': LAYER_COLORS[c.key], '--fd': `${i * -1.7}s` } as CSSProperties}
          >
            <i />
            {c.label}
          </span>
        ))}
      </div>

      <div className="showcase__caption">
        <span className="showcase__badge">{number}</span>
        <span className="showcase__name">{name}</span>
        <button
          type="button"
          className="showcase__link"
          onClick={() => store.selectTooth(fdi)}
          onMouseEnter={preloadDrawerChunks}
          onFocus={preloadDrawerChunks}
        >
          View in detail
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
