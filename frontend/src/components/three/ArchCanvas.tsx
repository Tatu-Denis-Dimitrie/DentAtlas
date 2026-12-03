/**
 * ArchCanvas — interactive 3D dental arches (docs/SPEC.md §6.3).
 *
 * CONTRACT (do not change the props without updating every caller):
 *  - Renders BOTH arches (upper + lower) of the given teeth inside a responsive WebGL canvas that fills its parent.
 *  - Reads from the store: dentition, selectedFdi, hoveredFdi, typeFilter, numbering,
 *    explorer.{showGums, showLabels, jawOpen, view, viewNonce}.
 *  - Writes to the store: store.hoverTooth(fdi | null) on pointer move, store.selectTooth(fdi) on click.
 *  - Must expose `data-fdi` attributes on any DOM overlay labels it renders (used by automation).
 */
import { useEffect, useRef, useState } from 'react';
import type { Tooth } from '../../types';
import { store, useAppStore } from '../../state/store';
import { ArchEngine, type ArchSettings } from '../../three/archScene';
import { usePrefersReducedMotion } from '../ui/useMediaQuery';
import './three.css';

export interface ArchCanvasProps {
  /** Teeth of the current dentition (32 permanent or 20 primary), already loaded. */
  teeth: Tooth[];
  className?: string;
}

export default function ArchCanvas({ teeth, className }: ArchCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ArchEngine | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const selectedFdi = useAppStore((s) => s.selectedFdi);
  const hoveredFdi = useAppStore((s) => s.hoveredFdi);
  const typeFilter = useAppStore((s) => s.typeFilter);
  const numbering = useAppStore((s) => s.numbering);
  const explorer = useAppStore((s) => s.explorer);
  const reducedMotion = usePrefersReducedMotion();

  const settings: ArchSettings = {
    selectedFdi,
    hoveredFdi,
    typeFilter,
    numbering,
    showGums: explorer.showGums,
    showLabels: explorer.showLabels,
    jawOpen: explorer.jawOpen,
    view: explorer.view,
    viewNonce: explorer.viewNonce,
    reducedMotion,
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let engine: ArchEngine;
    try {
      engine = new ArchEngine(
        host,
        {
          onHover: (fdi) => store.hoverTooth(fdi),
          onSelect: (fdi) => store.selectTooth(fdi),
          onStatus: setStatus,
        },
        settingsRef.current,
      );
    } catch (err) {
      console.error('[ArchCanvas] WebGL unavailable', err);
      setStatus('error');
      return;
    }
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
      if (store.getState().hoveredFdi !== null) store.hoverTooth(null);
    };
  }, [attempt]);

  const teethKey = teeth.map((t) => t.fdi).join(',');
  useEffect(() => {
    engineRef.current?.setTeeth(teeth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teethKey, attempt]);

  useEffect(() => {
    engineRef.current?.update(settingsRef.current);
  }, [selectedFdi, hoveredFdi, typeFilter, numbering, explorer, reducedMotion]);

  return (
    <div
      ref={hostRef}
      className={['arch', className].filter(Boolean).join(' ')}
      aria-label="Arcadele dentare în 3D. Trage pentru a roti, folosește rotița pentru zoom, click pe un dinte pentru detalii."
      role="img"
    >
      {status === 'loading' && (
        <div className="tv3d__status" role="status">
          <span className="tv3d__spinner" aria-hidden="true" />
          Se generează dinții…
        </div>
      )}
      {status === 'error' && (
        <div className="tv3d__error" role="alert">
          <p>Scena 3D nu a putut fi afișată.</p>
          <button type="button" className="btn btn-sm" onClick={() => setAttempt((n) => n + 1)}>
            Reîncearcă
          </button>
        </div>
      )}
    </div>
  );
}
