/**
 * ToothDrawer — the tooth detail panel (docs/SPEC.md §5.6). Global overlay, open while store.selectedFdi != null.
 * Dialog semantics, focus trap, Esc closes, ←/→ previous/next tooth, page scroll locked.
 */
import { Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Box, ChevronLeft, ChevronRight, Layers, RotateCcw, ScanLine, Sparkles, X } from 'lucide-react';
import type { Tooth } from '../../types';
import { useAllTeeth, useTooth } from '../../api/hooks';
import { store, useAppStore, type CutMode } from '../../state/store';
import { NUMBERING_LABELS, TYPE_LABELS, adjacentTooth, locationLabel } from '../../lib/teeth';
import { TYPE_COLORS } from '../../three/palette';
import { IconButton } from '../ui/IconButton';
import { Segmented, type SegmentedOption } from '../ui/Segmented';
import { Slider } from '../ui/Slider';
import { Switch } from '../ui/Switch';
import { TabList, TabPanel } from '../ui/Tabs';
import { LoadingState, WidgetBoundary } from '../ui/StateViews';
import { LazyToothSection2D, LazyToothViewer3D } from '../ui/lazy3d';
import { useScrollLock } from '../ui/scrollLock';
import { usePrefersReducedMotion } from '../ui/useMediaQuery';
import { cx } from '../ui/cx';
import { InfoCards, LayerPanel } from './DrawerInfo';
import './ToothDrawer.css';

type ViewerTab = '3d' | '2d';

const CUT_OPTIONS: readonly SegmentedOption<CutMode>[] = [
  { value: 'none', label: 'Fără' },
  { value: 'buccolingual', label: 'Vestibulo-orală', title: 'Secțiune vestibulo-orală (de la obraz spre limbă)' },
  { value: 'mesiodistal', label: 'Mezio-distală', title: 'Secțiune mezio-distală (de la un dinte vecin la celălalt)' },
];

const TABS = [
  { value: '3d' as const, label: 'Model 3D', icon: <Box size={15} /> },
  { value: '2d' as const, label: 'Secțiune 2D', icon: <ScanLine size={15} /> },
];

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export default function ToothDrawer() {
  const selectedFdi = useAppStore((s) => s.selectedFdi);
  const reduced = usePrefersReducedMotion();
  // Keep the panel mounted briefly after closing so it can slide out.
  const [shownFdi, setShownFdi] = useState<number | null>(selectedFdi);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (selectedFdi != null) {
      setShownFdi(selectedFdi);
      setClosing(false);
      return;
    }
    if (shownFdi == null) return;
    if (reduced) {
      setShownFdi(null);
      return;
    }
    setClosing(true);
    const t = window.setTimeout(() => {
      setShownFdi(null);
      setClosing(false);
    }, 280);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFdi, reduced]);

  if (shownFdi == null) return null;
  return <DrawerShell fdi={shownFdi} closing={closing} />;
}

function DrawerShell({ fdi, closing }: { fdi: number; closing: boolean }) {
  const all = useAllTeeth();
  const tooth = useTooth(fdi);
  const numbering = useAppStore((s) => s.numbering);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<ViewerTab>('3d');
  useScrollLock(true);

  // Focus management: focus the close button on open, restore the previous focus on close.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLButtonElement>('.drawer__close')?.focus({ preventScroll: true });
    return () => {
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true });
    };
  }, []);

  const siblings = all.data?.filter((t) => t.dentition === (tooth?.dentition ?? (fdi >= 51 ? 'primary' : 'permanent'))) ?? [];
  const go = (dir: 1 | -1) => {
    const next = adjacentTooth(siblings, fdi, dir);
    if (next) store.selectTooth(next.fdi);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      store.selectTooth(null);
      return;
    }
    if (e.key === 'Tab') {
      const nodes = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((n) => n.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const target = e.target as HTMLElement;
      // Arrow keys belong to sliders, radio groups and tab lists when they have the focus.
      if (target.closest('input, [role="radiogroup"], [role="tablist"], [role="slider"]')) return;
      e.preventDefault();
      go(e.key === 'ArrowLeft' ? -1 : 1);
    }
  };

  const titleId = `drawer-title-${fdi}`;
  return (
    <div className={cx('drawer', closing && 'is-closing')}>
      <div className="drawer__backdrop" onClick={() => store.selectTooth(null)} aria-hidden="true" />
      <div
        ref={dialogRef}
        className="drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        style={tooth ? ({ '--type-color': TYPE_COLORS[tooth.type] } as CSSProperties) : undefined}
      >
        <header className="drawer__head">
          <div className="drawer__title-wrap">
            {tooth ? (
              <>
                <p className="drawer__kicker">
                  <span className="type-chip">{TYPE_LABELS[tooth.type].singular}</span>
                  <span>{locationLabel(tooth)}</span>
                  <span className="drawer__dent">{tooth.dentition === 'primary' ? 'Dinte temporar' : 'Dinte permanent'}</span>
                </p>
                <h2 id={titleId} className="drawer__title">
                  {tooth.name}
                </h2>
                {tooth.popularName && <p className="drawer__popular">„{tooth.popularName}”</p>}
              </>
            ) : (
              <h2 id={titleId} className="drawer__title">
                Dintele {fdi}
              </h2>
            )}
          </div>
          {tooth && (
            <div className="drawer__badges" aria-label="Numărul dintelui în cele trei sisteme">
              {(['fdi', 'universal', 'palmer'] as const).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  className={cx('drawer__badge', numbering === sys && 'is-active')}
                  onClick={() => store.setNumbering(sys)}
                  aria-pressed={numbering === sys}
                  title={`Folosește sistemul ${NUMBERING_LABELS[sys].name}`}
                >
                  <span>{NUMBERING_LABELS[sys].short}</span>
                  <strong className="mono">{sys === 'fdi' ? tooth.fdi : sys === 'universal' ? tooth.universal : tooth.palmer}</strong>
                </button>
              ))}
            </div>
          )}
          <div className="drawer__nav">
            <IconButton label="Dintele anterior" tooltipText="Dintele anterior (←)" icon={<ChevronLeft />} onClick={() => go(-1)} disabled={siblings.length === 0} />
            <IconButton label="Dintele următor" tooltipText="Dintele următor (→)" icon={<ChevronRight />} onClick={() => go(1)} disabled={siblings.length === 0} />
            <IconButton className="drawer__close" label="Închide" tooltipText="Închide (Esc)" icon={<X />} variant="solid" onClick={() => store.selectTooth(null)} />
          </div>
        </header>

        {!tooth ? (
          <div className="drawer__loading">
            {all.error ? (
              <p className="muted">Datele dintelui nu au putut fi încărcate.</p>
            ) : (
              <LoadingState label="Se încarcă dintele…" />
            )}
          </div>
        ) : (
          <div className="drawer__body">
            <section className="drawer__viewer" aria-label="Vizualizare">
              <TabList items={TABS} value={tab} onChange={setTab} ariaLabel="Tipul vizualizării" idBase="drawer-view" className="drawer__tabs" />
              <TabPanel idBase="drawer-view" value={tab} className="drawer__stage">
                <WidgetBoundary resetKeys={[tooth.fdi, tab]}>
                  <Suspense fallback={<div className="drawer__stage-skel skeleton" aria-hidden="true" />}>
                    {tab === '3d' ? (
                      <LazyToothViewer3D tooth={tooth} mode="interactive" />
                    ) : (
                      <div className="drawer__section-wrap">
                        <LazyToothSection2D tooth={tooth} className="drawer__section" />
                      </div>
                    )}
                  </Suspense>
                </WidgetBoundary>
              </TabPanel>
              <ViewerToolbar tab={tab} />
            </section>
            <aside className="drawer__info" aria-label="Informații despre dinte">
              <LayerPanel tooth={tooth} />
              <InfoCards tooth={tooth} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function ViewerToolbar({ tab }: { tab: ViewerTab }) {
  const viewer = useAppStore((s) => s.viewer);
  const reduced = usePrefersReducedMotion();
  const in3d = tab === '3d';
  return (
    <div className="drawer__toolbar" role="group" aria-label="Opțiunile vizualizării">
      {in3d ? (
        <>
          <div className="drawer__tool drawer__tool--cut">
            <span className="drawer__tool-caption">Secțiune</span>
            <Segmented options={CUT_OPTIONS} value={viewer.cut} onChange={(cut) => store.setViewer({ cut, cutOffset: 0 })} ariaLabel="Planul de secțiune" size="sm" />
          </div>
          <Slider
            label="Poziția secțiunii"
            value={viewer.cutOffset}
            min={-1}
            max={1}
            step={0.02}
            centered
            disabled={viewer.cut === 'none'}
            onChange={(v) => store.setViewer({ cutOffset: v })}
            format={(v) => (Math.abs(v) < 0.01 ? 'prin canale' : `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`)}
            className="drawer__slider"
          />
          <div className="drawer__switches">
            <Switch size="sm" checked={viewer.xray} onChange={(xray) => store.setViewer({ xray })} label="Raze X" icon={<Sparkles size={14} />} />
            <Switch
              size="sm"
              checked={viewer.autoRotate && !reduced}
              disabled={reduced}
              onChange={(autoRotate) => store.setViewer({ autoRotate })}
              label="Auto-rotire"
              icon={<RotateCcw size={14} />}
              title={reduced ? 'Dezactivată: sistemul tău preferă mai puțină mișcare' : undefined}
            />
            <button type="button" className="btn btn-sm drawer__reset" onClick={() => store.resetViewer()}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          </div>
        </>
      ) : (
        <p className="drawer__tool-note">
          <Layers size={15} aria-hidden="true" />
          Treci cu mouse-ul peste ilustrație pentru numele fiecărui strat; click îl evidențiază în listă.
        </p>
      )}
    </div>
  );
}

export type { Tooth };
