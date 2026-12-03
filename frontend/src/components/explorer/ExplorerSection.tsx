/**
 * ExplorerSection (#explore) — the interactive dentition explorer (docs/SPEC.md §5.5 item 3):
 * toolbar wired to the store, a large stage with the 3D arches (or the odontogram), a hovered-tooth card,
 * a legend of tooth types and the "click a tooth" hint.
 */
import { Suspense, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Box, Eye, Grid3x3, Hand, MousePointerClick, MoveVertical, Tags } from 'lucide-react';
import type { Dentition, NumberingSystem, ToothType } from '../../types';
import { useTeeth, useTooth } from '../../api/hooks';
import { store, useAppStore, type ArchViewPreset } from '../../state/store';
import { NUMBERING_LABELS, TYPE_LABELS, TYPE_ORDER, locationLabel, toothNumber } from '../../lib/teeth';
import { TYPE_COLORS } from '../../three/palette';
import { Segmented, type SegmentedOption } from '../ui/Segmented';
import { Switch } from '../ui/Switch';
import { Slider } from '../ui/Slider';
import { ErrorState, WidgetBoundary } from '../ui/StateViews';
import { LazyArchCanvas, preloadDrawerChunks } from '../ui/lazy3d';
import { useReveal } from '../ui/useReveal';
import { pluralize } from '../ui/plural';
import { cx } from '../ui/cx';
import Odontogram from './Odontogram';
import StageSkeleton from './StageSkeleton';
import { countByType } from './explorerUtils';
import './ExplorerSection.css';

type StageView = '3d' | 'chart';

const DENTITION_OPTIONS: readonly SegmentedOption<Dentition>[] = [
  { value: 'permanent', label: 'Permanent', meta: '32' },
  { value: 'primary', label: 'Primary', meta: '20' },
];

const NUMBERING_OPTIONS: readonly SegmentedOption<NumberingSystem>[] = (['fdi', 'universal', 'palmer'] as const).map((k) => ({
  value: k,
  label: NUMBERING_LABELS[k].short,
  title: NUMBERING_LABELS[k].name,
}));

const VIEW_OPTIONS: readonly SegmentedOption<ArchViewPreset>[] = [
  { value: 'front', label: 'Front' },
  { value: 'upper', label: 'Upper occlusal', ariaLabel: 'Occlusal view of the upper arch' },
  { value: 'lower', label: 'Lower occlusal', ariaLabel: 'Occlusal view of the lower arch' },
  { value: 'right', label: 'Right side', ariaLabel: "Side view from the patient's right" },
  { value: 'left', label: 'Left side', ariaLabel: "Side view from the patient's left" },
];

const STAGE_OPTIONS: readonly SegmentedOption<StageView>[] = [
  { value: '3d', label: '3D', icon: <Box size={15} /> },
  { value: 'chart', label: 'Odontogram', icon: <Grid3x3 size={15} /> },
];

/** True once the element has come within margin of the viewport (stays true). */
function useNearViewport(ref: RefObject<HTMLElement | null>, margin = '600px'): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

export default function ExplorerSection() {
  const ref = useReveal<HTMLElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  // The WebGL scene is created only when the stage approaches the viewport (faster first load, less GPU memory).
  const near = useNearViewport(stageRef);
  const dentition = useAppStore((s) => s.dentition);
  const numbering = useAppStore((s) => s.numbering);
  const typeFilter = useAppStore((s) => s.typeFilter);
  const explorer = useAppStore((s) => s.explorer);
  const hoveredFdi = useAppStore((s) => s.hoveredFdi);
  const [stage, setStage] = useState<StageView>('3d');
  const { data: teeth, error, loading, reload } = useTeeth(dentition);
  const hovered = useTooth(hoveredFdi);
  const counts = countByType(teeth);
  const total = teeth?.length ?? (dentition === 'permanent' ? 32 : 20);

  return (
    <section id="explore" ref={ref} className="section explorer" aria-labelledby="explore-title">
      <div className="explorer__glow" aria-hidden="true" />
      <div className="container">
        <header className="section-head reveal">
          <span className="eyebrow">3D explorer</span>
          <h2 id="explore-title" className="title-xl">
            Explore the <span className="gradient-text">complete dentition</span>
          </h2>
          <p className="lead">
            Every tooth, arranged on the arches as in a real mouth. Rotate the scene, open the mouth, filter by type and click any
            tooth to see its layers, nerves and blood vessels.
          </p>
        </header>

        <div className="explorer__toolbar glass reveal" style={{ '--reveal-delay': '80ms' } as CSSProperties} role="toolbar" aria-label="Explorer options">
          <div className="explorer__group">
            <span className="explorer__caption">Dentition</span>
            <Segmented options={DENTITION_OPTIONS} value={dentition} onChange={(d) => store.setDentition(d)} ariaLabel="Displayed dentition" size="sm" />
          </div>
          <div className="explorer__group">
            <span className="explorer__caption">Numbering</span>
            <Segmented options={NUMBERING_OPTIONS} value={numbering} onChange={(n) => store.setNumbering(n)} ariaLabel="Numbering system" size="sm" />
          </div>
          <div className="explorer__group explorer__group--types">
            <span className="explorer__caption">Type</span>
            <div className="explorer__chips" role="group" aria-label="Filter by tooth type">
              <button type="button" className="chip explorer__chip" aria-pressed={typeFilter === 'all'} onClick={() => store.setTypeFilter('all')}>
                All
              </button>
              {TYPE_ORDER.map((t) => (
                <TypeChip key={t} type={t} active={typeFilter === t} count={counts[t]} />
              ))}
            </div>
          </div>
          <div className="explorer__group explorer__group--stage">
            <Segmented options={STAGE_OPTIONS} value={stage} onChange={setStage} ariaLabel="View mode" size="sm" />
          </div>
        </div>

        <div ref={stageRef} className="explorer__stage glass reveal" style={{ '--reveal-delay': '140ms' } as CSSProperties}>
          <div className="explorer__canvas">
            {error && !teeth ? (
              <ErrorState
                className="ui-state--fill"
                title="Could not load the teeth"
                message="Check your connection and try again."
                onRetry={reload}
              />
            ) : !teeth || (loading && teeth.length === 0) || (stage === '3d' && !near) ? (
              <StageSkeleton variant={stage === '3d' ? 'arch' : 'chart'} />
            ) : stage === '3d' ? (
              <WidgetBoundary resetKeys={[dentition]} title="The 3D scene could not be displayed">
                <Suspense fallback={<StageSkeleton label="Loading the 3D scene…" />}>
                  <LazyArchCanvas teeth={teeth} />
                </Suspense>
              </WidgetBoundary>
            ) : (
              <div className="explorer__chart" onPointerEnter={preloadDrawerChunks}>
                <Odontogram teeth={teeth} size="lg" />
              </div>
            )}
          </div>

          {stage === '3d' && teeth && (
            <div className="explorer__controls" role="group" aria-label="3D scene controls">
              <Segmented
                options={VIEW_OPTIONS}
                value={explorer.view}
                onChange={(v) => store.setView(v)}
                ariaLabel="Camera presets"
                size="sm"
                kind="buttons"
                className="explorer__views"
              />
              <div className="explorer__sliders">
                <Slider
                  label="Mouth opening"
                  icon={<MoveVertical size={14} />}
                  value={explorer.jawOpen}
                  onChange={(v) => store.setExplorer({ jawOpen: v })}
                  format={(v) => `${Math.round(v * 100)}%`}
                  className="explorer__slider"
                />
                <Switch
                  size="sm"
                  checked={explorer.showGums}
                  onChange={(v) => store.setExplorer({ showGums: v })}
                  label="Gums"
                  icon={<Eye size={14} />}
                />
                <Switch
                  size="sm"
                  checked={explorer.showLabels}
                  onChange={(v) => store.setExplorer({ showLabels: v })}
                  label="Labels"
                  icon={<Tags size={14} />}
                />
              </div>
            </div>
          )}

          <div className="explorer__hud" aria-live="polite">
            {hovered ? (
              <div className="explorer__card" style={{ '--type-color': TYPE_COLORS[hovered.type] } as CSSProperties}>
                <span className="explorer__card-num mono">
                  {NUMBERING_LABELS[numbering].short} {toothNumber(hovered, numbering)}
                </span>
                <strong className="explorer__card-name">{hovered.name}</strong>
                <span className="explorer__card-meta">
                  <span className="type-chip">{TYPE_LABELS[hovered.type].singular}</span>
                  <span>{locationLabel(hovered)}</span>
                </span>
                {hovered.popularName && <span className="explorer__card-pop">“{hovered.popularName}”</span>}
              </div>
            ) : (
              <p className="explorer__hint">
                <MousePointerClick size={16} aria-hidden="true" />
                Click a tooth for details
                {stage === '3d' && (
                  <span className="explorer__hint-sub">
                    <Hand size={14} aria-hidden="true" /> drag to rotate · scroll to zoom
                  </span>
                )}
              </p>
            )}
          </div>

          <ul className="explorer__legend" aria-label="Tooth type legend">
            {TYPE_ORDER.filter((t) => counts[t] > 0 || !teeth).map((t) => (
              <li
                key={t}
                className={cx(typeFilter !== 'all' && typeFilter !== t && 'is-dim')}
                style={{ '--type-color': TYPE_COLORS[t] } as CSSProperties}
              >
                <i aria-hidden="true" />
                {TYPE_LABELS[t].plural}
                <span className="mono">{counts[t]}</span>
              </li>
            ))}
            <li className="explorer__legend-total">{pluralize(total, 'tooth', 'teeth')}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function TypeChip({ type, active, count }: { type: ToothType; active: boolean; count: number }) {
  return (
    <button
      type="button"
      className="chip explorer__chip"
      aria-pressed={active}
      disabled={count === 0}
      title={count === 0 ? 'Not present in the primary dentition' : undefined}
      onClick={() => store.setTypeFilter(active ? 'all' : type)}
      style={{ '--type-color': TYPE_COLORS[type] } as CSSProperties}
    >
      <i className="explorer__chip-dot" aria-hidden="true" />
      {TYPE_LABELS[type].plural}
    </button>
  );
}
