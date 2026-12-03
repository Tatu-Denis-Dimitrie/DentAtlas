/**
 * Odontogram — accessible 2D dental chart (docs/SPEC.md §5.6). Owner: shell agent (Workflow 1).
 *
 * CONTRACT (used by ExplorerSection and NumberingSection):
 *  - Two rows (upper / lower) in dentist-facing chart order (lib/teeth.ts chartRows): patient's right on the LEFT.
 *  - Every tooth is a <button data-fdi={fdi}> with an aria-label containing its full Romanian name and number.
 *  - Reads store: numbering, selectedFdi, hoveredFdi, typeFilter. Writes: store.hoverTooth, and on click
 *    calls `onSelect(fdi)` if given, else store.selectTooth(fdi).
 *  - Keyboard: arrow keys move focus between teeth, Enter/Space selects.
 *
 * Details: upper teeth are drawn crown-down and lower teeth crown-up, both touching the occlusal line, like a real
 * dental chart; every silhouette is generated from the tooth's average dimensions (glyphGeometry.ts), so widths and
 * root lengths are proportional. Roving tabindex (one tab stop): ←/→ follow chart order, ↑/↓ switch arcade,
 * Home/End jump to the ends of the row. Focus and hover both update store.hoveredFdi. The chart scales with its
 * container (container query units) and scrolls horizontally on very small screens.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Tooth } from '../../types';
import { chartRows, NUMBERING_LABELS, toothNumber } from '../../lib/teeth';
import { store, useAppStore } from '../../state/store';
import { TYPE_COLORS } from '../../three/palette';
import { cx } from '../ui/cx';
import { preloadDrawerChunks } from '../ui/lazy3d';
import ToothGlyph from './ToothGlyph';
import { getToothGlyph } from './glyphGeometry';
import './Odontogram.css';

export interface OdontogramProps {
  teeth: Tooth[]
  size?: 'sm' | 'lg'
  /** Show the tooth number under each tooth (in the active numbering system). Default true. */
  showNumbers?: boolean
  onSelect?: (fdi: number) => void
  className?: string
}

/** Gap between neighbouring teeth and at the midline, in mm (scaled like the teeth). */
const GAP_MM = 0.55;
const MIDLINE_MM = 3.2;
/** Padding around each silhouette, in mm (must match the ToothGlyph `pad`). */
const PAD_MM = 0.6;

const r2 = (v: number) => Math.round(v * 100) / 100;

function measureChart(rows: { upper: Tooth[]; lower: Tooth[] }) {
  const sum = (r: Tooth[]) => r.reduce((a, t) => a + t.dimensions.mesiodistal, 0);
  const n = Math.max(rows.upper.length, rows.lower.length);
  const width = Math.max(sum(rows.upper), sum(rows.lower)) + Math.max(0, n - 2) * GAP_MM + MIDLINE_MM;
  const height = (r: Tooth[]) =>
    r.reduce((m, t) => {
      const b = getToothGlyph(t).bounds;
      return Math.max(m, b.maxY - b.minY + 2 * PAD_MM);
    }, 0);
  return { width: r2(width + 2.5), upperH: r2(height(rows.upper)), lowerH: r2(height(rows.lower)) };
}

const isPatientRight = (t: Tooth) => t.quadrant % 4 === 1 || t.quadrant % 4 === 0;

export default function Odontogram({ teeth, size = 'lg', showNumbers = true, onSelect, className }: OdontogramProps) {
  const numbering = useAppStore((s) => s.numbering);
  const selectedFdi = useAppStore((s) => s.selectedFdi);
  const hoveredFdi = useAppStore((s) => s.hoveredFdi);
  const typeFilter = useAppStore((s) => s.typeFilter);

  const rows = useMemo(() => chartRows(teeth), [teeth]);
  const order = useMemo(() => [...rows.upper, ...rows.lower], [rows]);
  const metrics = useMemo(() => measureChart(rows), [rows]);
  const primary = teeth[0]?.dentition === 'primary';

  const [focusFdi, setFocusFdi] = useState<number | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const hintId = useId();

  const has = (fdi: number | null): fdi is number => fdi != null && order.some((t) => t.fdi === fdi);
  const rovingFdi = has(focusFdi) ? focusFdi : has(selectedFdi) ? selectedFdi : (order[0]?.fdi ?? null);

  // Detect horizontal overflow (small screens) and keep the midline centred when it appears.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let wasOverflowing = false;
    const update = () => {
      const over = el.scrollWidth > el.clientWidth + 1;
      setOverflowing(over);
      if (over && !wasOverflowing) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      wasOverflowing = over;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [teeth]);

  const select = (fdi: number) => (onSelect ? onSelect(fdi) : store.selectTooth(fdi));

  const moveTo = (t: Tooth | undefined) => {
    if (!t) return;
    setFocusFdi(t.fdi);
    const btn = buttons.current.get(t.fdi);
    btn?.focus();
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, t: Tooth) => {
    const upper = rows.upper.includes(t);
    const row = upper ? rows.upper : rows.lower;
    const i = row.indexOf(t);
    const k = order.indexOf(t);
    switch (e.key) {
      case 'ArrowRight':
        moveTo(order[(k + 1) % order.length]);
        break;
      case 'ArrowLeft':
        moveTo(order[(k - 1 + order.length) % order.length]);
        break;
      case 'ArrowUp':
        if (!upper) moveTo(rows.upper[Math.min(i, rows.upper.length - 1)]);
        break;
      case 'ArrowDown':
        if (upper) moveTo(rows.lower[Math.min(i, rows.lower.length - 1)]);
        break;
      case 'Home':
        moveTo(row[0]);
        break;
      case 'End':
        moveTo(row[row.length - 1]);
        break;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  const releaseHover = (fdi: number) => {
    if (store.getState().hoveredFdi === fdi) store.hoverTooth(null);
  };

  const renderTooth = (t: Tooth, row: 'upper' | 'lower') => {
    const num = toothNumber(t, numbering);
    const selected = selectedFdi === t.fdi;
    const dimmed = typeFilter !== 'all' && t.type !== typeFilter;
    const match = typeFilter !== 'all' && t.type === typeFilter;
    return (
      <button
        key={t.fdi}
        ref={(el) => {
          if (el) buttons.current.set(t.fdi, el);
          return () => {
            buttons.current.delete(t.fdi);
          };
        }}
        type="button"
        data-fdi={t.fdi}
        className={cx(
          'odo__tooth',
          hoveredFdi === t.fdi && 'is-hovered',
          selected && 'is-selected',
          dimmed && 'is-dimmed',
          match && 'is-match',
        )}
        style={{ '--md': t.dimensions.mesiodistal, '--type-color': TYPE_COLORS[t.type] } as CSSProperties}
        tabIndex={t.fdi === rovingFdi ? 0 : -1}
        aria-label={`${t.name}, ${NUMBERING_LABELS[numbering].short} ${num}`}
        aria-current={selected ? 'true' : undefined}
        aria-haspopup="dialog"
        onClick={() => select(t.fdi)}
        onMouseEnter={() => {
          store.hoverTooth(t.fdi);
          preloadDrawerChunks();
        }}
        onMouseLeave={() => releaseHover(t.fdi)}
        onFocus={() => {
          setFocusFdi(t.fdi);
          store.hoverTooth(t.fdi);
          preloadDrawerChunks();
        }}
        onBlur={() => releaseHover(t.fdi)}
        onKeyDown={(e) => onKeyDown(e, t)}
      >
        <span className="odo__glyph">
          <ToothGlyph tooth={t} flipX={!isPatientRight(t)} flipY={row === 'upper'} pad={PAD_MM} />
        </span>
        {showNumbers && <span className="odo__num">{num}</span>}
      </button>
    );
  };

  const half = (r: Tooth[]) => {
    const mid = Math.ceil(r.length / 2);
    return [r.slice(0, mid), r.slice(mid)] as const;
  };
  const [upperRight, upperLeft] = half(rows.upper);
  const [lowerRight, lowerLeft] = half(rows.lower);
  const q = primary ? { ur: 5, ul: 6, ll: 7, lr: 8 } : { ur: 1, ul: 2, ll: 3, lr: 4 };
  const lg = size === 'lg';

  return (
    <div
      className={cx(
        'odo',
        `odo--${size}`,
        primary && 'odo--primary',
        numbering === 'palmer' && 'odo--palmer',
        typeFilter !== 'all' && 'odo--filtered',
        className,
      )}
      style={{ '--total-mm': metrics.width } as CSSProperties}
    >
      <div ref={scrollerRef} className={cx('odo__scroller', overflowing && 'is-overflowing')}>
        <div
          className="odo__chart"
          role="group"
          aria-label={`Odontogramă — dentiție ${primary ? 'temporară' : 'permanentă'}, ${teeth.length} de dinți`}
          aria-describedby={hintId}
          style={{ '--upper-h': metrics.upperH, '--lower-h': metrics.lowerH } as CSSProperties}
        >
          {lg && (
            <div className="odo__labels odo__labels--top" aria-hidden="true">
              <span>
                <b>Cadranul {q.ur}</b> dreapta sus
              </span>
              <span className="odo__jaw">Maxilar</span>
              <span>
                <b>Cadranul {q.ul}</b> stânga sus
              </span>
            </div>
          )}
          <div className="odo__row odo__row--upper" role="group" aria-label="Arcada superioară (maxilar)">
            <div className="odo__half">{upperRight.map((t) => renderTooth(t, 'upper'))}</div>
            <div className="odo__half">{upperLeft.map((t) => renderTooth(t, 'upper'))}</div>
          </div>
          <div className="odo__occlusal" aria-hidden="true" />
          <div className="odo__row odo__row--lower" role="group" aria-label="Arcada inferioară (mandibulă)">
            <div className="odo__half">{lowerRight.map((t) => renderTooth(t, 'lower'))}</div>
            <div className="odo__half">{lowerLeft.map((t) => renderTooth(t, 'lower'))}</div>
          </div>
          {lg && (
            <div className="odo__labels odo__labels--bottom" aria-hidden="true">
              <span>
                <b>Cadranul {q.lr}</b> dreapta jos
              </span>
              <span className="odo__jaw">Mandibulă</span>
              <span>
                <b>Cadranul {q.ll}</b> stânga jos
              </span>
            </div>
          )}
          <span className="odo__midline" aria-hidden="true" />
        </div>
      </div>
      <p id={hintId} className="visually-hidden">
        Folosește săgețile pentru a te deplasa între dinți și Enter sau Spațiu pentru a deschide detaliile dintelui.
      </p>
      {lg && (
        <p className="odo__caption">
          Vedere din fața pacientului: partea dreaptă a pacientului apare în stânga diagramei.
        </p>
      )}
    </div>
  );
}
