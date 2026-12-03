/**
 * ExplorerSection (#explorare) — the interactive dentition explorer (docs/SPEC.md §5.5 item 3):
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
import { roCount } from '../ui/ro';
import { cx } from '../ui/cx';
import Odontogram from './Odontogram';
import StageSkeleton from './StageSkeleton';
import { countByType } from './explorerUtils';
import './ExplorerSection.css';

type StageView = '3d' | 'chart';

const DENTITION_OPTIONS: readonly SegmentedOption<Dentition>[] = [
  { value: 'permanent', label: 'Permanentă', meta: '32' },
  { value: 'primary', label: 'Temporară', meta: '20' },
];

const NUMBERING_OPTIONS: readonly SegmentedOption<NumberingSystem>[] = (['fdi', 'universal', 'palmer'] as const).map((k) => ({
  value: k,
  label: NUMBERING_LABELS[k].short,
  title: NUMBERING_LABELS[k].name,
}));

const VIEW_OPTIONS: readonly SegmentedOption<ArchViewPreset>[] = [
  { value: 'front', label: 'Frontal' },
  { value: 'upper', label: 'Ocluzal sus', ariaLabel: 'Vedere ocluzală a arcadei superioare' },
  { value: 'lower', label: 'Ocluzal jos', ariaLabel: 'Vedere ocluzală a arcadei inferioare' },
  { value: 'right', label: 'Lateral dr.', ariaLabel: 'Vedere laterală din dreapta pacientului' },
  { value: 'left', label: 'Lateral st.', ariaLabel: 'Vedere laterală din stânga pacientului' },
];

const STAGE_OPTIONS: readonly SegmentedOption<StageView>[] = [
  { value: '3d', label: '3D', icon: <Box size={15} /> },
  { value: 'chart', label: 'Odontogramă', icon: <Grid3x3 size={15} /> },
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
    <section id="explorare" ref={ref} className="section explorer" aria-labelledby="explorare-title">
      <div className="explorer__glow" aria-hidden="true" />
      <div className="container">
        <header className="section-head reveal">
          <span className="eyebrow">Explorator 3D</span>
          <h2 id="explorare-title" className="title-xl">
            Explorează <span className="gradient-text">dantura completă</span>
          </h2>
          <p className="lead">
            Toți dinții, așezați pe arcade exact ca în gură. Rotește scena, deschide gura, filtrează după tip și dă click pe orice
            dinte pentru a-i vedea straturile, nervii și vasele de sânge.
          </p>
        </header>

        <div className="explorer__toolbar glass reveal" style={{ '--reveal-delay': '80ms' } as CSSProperties} role="toolbar" aria-label="Opțiunile exploratorului">
          <div className="explorer__group">
            <span className="explorer__caption">Dentiție</span>
            <Segmented options={DENTITION_OPTIONS} value={dentition} onChange={(d) => store.setDentition(d)} ariaLabel="Dentiția afișată" size="sm" />
          </div>
          <div className="explorer__group">
            <span className="explorer__caption">Numerotare</span>
            <Segmented options={NUMBERING_OPTIONS} value={numbering} onChange={(n) => store.setNumbering(n)} ariaLabel="Sistemul de numerotare" size="sm" />
          </div>
          <div className="explorer__group explorer__group--types">
            <span className="explorer__caption">Tip</span>
            <div className="explorer__chips" role="group" aria-label="Filtrează după tipul dintelui">
              <button type="button" className="chip explorer__chip" aria-pressed={typeFilter === 'all'} onClick={() => store.setTypeFilter('all')}>
                Toate
              </button>
              {TYPE_ORDER.map((t) => (
                <TypeChip key={t} type={t} active={typeFilter === t} count={counts[t]} />
              ))}
            </div>
          </div>
          <div className="explorer__group explorer__group--stage">
            <Segmented options={STAGE_OPTIONS} value={stage} onChange={setStage} ariaLabel="Modul de vizualizare" size="sm" />
          </div>
        </div>

        <div ref={stageRef} className="explorer__stage glass reveal" style={{ '--reveal-delay': '140ms' } as CSSProperties}>
          <div className="explorer__canvas">
            {error && !teeth ? (
              <ErrorState
                className="ui-state--fill"
                title="Nu am putut încărca dinții"
                message="Verifică conexiunea și încearcă din nou."
                onRetry={reload}
              />
            ) : !teeth || (loading && teeth.length === 0) || (stage === '3d' && !near) ? (
              <StageSkeleton variant={stage === '3d' ? 'arch' : 'chart'} />
            ) : stage === '3d' ? (
              <WidgetBoundary resetKeys={[dentition]} title="Scena 3D nu a putut fi afișată">
                <Suspense fallback={<StageSkeleton label="Se încarcă scena 3D…" />}>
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
            <div className="explorer__controls" role="group" aria-label="Controalele scenei 3D">
              <Segmented
                options={VIEW_OPTIONS}
                value={explorer.view}
                onChange={(v) => store.setView(v)}
                ariaLabel="Vederi predefinite"
                size="sm"
                kind="buttons"
                className="explorer__views"
              />
              <div className="explorer__sliders">
                <Slider
                  label="Deschiderea gurii"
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
                  label="Gingie"
                  icon={<Eye size={14} />}
                />
                <Switch
                  size="sm"
                  checked={explorer.showLabels}
                  onChange={(v) => store.setExplorer({ showLabels: v })}
                  label="Etichete"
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
                {hovered.popularName && <span className="explorer__card-pop">„{hovered.popularName}”</span>}
              </div>
            ) : (
              <p className="explorer__hint">
                <MousePointerClick size={16} aria-hidden="true" />
                Click pe un dinte pentru detalii
                {stage === '3d' && (
                  <span className="explorer__hint-sub">
                    <Hand size={14} aria-hidden="true" /> trage pentru a roti · rotița pentru zoom
                  </span>
                )}
              </p>
            )}
          </div>

          <ul className="explorer__legend" aria-label="Legenda tipurilor de dinți">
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
            <li className="explorer__legend-total">{roCount(total, 'dinte', 'dinți')}</li>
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
      title={count === 0 ? 'Nu există în dentiția temporară' : undefined}
      onClick={() => store.setTypeFilter(active ? 'all' : type)}
      style={{ '--type-color': TYPE_COLORS[type] } as CSSProperties}
    >
      <i className="explorer__chip-dot" aria-hidden="true" />
      {TYPE_LABELS[type].plural}
    </button>
  );
}
