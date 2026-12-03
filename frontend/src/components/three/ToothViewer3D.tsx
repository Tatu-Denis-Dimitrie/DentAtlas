/**
 * ToothViewer3D — single-tooth 3D viewer with anatomical layers (docs/SPEC.md §6.4).
 *
 * CONTRACT (do not change the props without updating every caller):
 *  - mode "interactive" (detail drawer): orbit controls; reads store.layers, store.activeLayer,
 *    store.viewer.{xray, cut, cutOffset, autoRotate}; on hovering/clicking a layer mesh calls store.setActiveLayer(key).
 *  - mode "showcase" (hero): no controls UI, ignores the store, slow auto-rotation, x-ray look with glowing pulp/nerves.
 *  - Fills its parent element (width/height 100%); handles resize, pauses rendering when off-screen, disposes GPU resources on unmount.
 */
import { useEffect, useRef, useState } from 'react';
import type { Tooth } from '../../types';
import { store, useAppStore } from '../../state/store';
import { ToothViewerEngine, type ViewerSettings } from '../../three/toothViewer';
import { usePrefersReducedMotion } from '../ui/useMediaQuery';
import './three.css';

export interface ToothViewer3DProps {
  tooth: Tooth;
  mode?: 'interactive' | 'showcase';
  className?: string;
}

type Status = 'loading' | 'ready' | 'busy' | 'error';

export default function ToothViewer3D({ tooth, mode = 'interactive', className }: ToothViewer3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ToothViewerEngine | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);
  const showcase = mode === 'showcase';
  const layers = useAppStore((s) => s.layers);
  const activeLayer = useAppStore((s) => s.activeLayer);
  const viewer = useAppStore((s) => s.viewer);
  const reducedMotion = usePrefersReducedMotion();

  const settingsRef = useRef<ViewerSettings>({ ...viewer, layers, activeLayer, reducedMotion });
  settingsRef.current = { ...viewer, layers, activeLayer, reducedMotion };

  // Engine lifetime.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let engine: ToothViewerEngine;
    try {
      engine = new ToothViewerEngine(
        host,
        {
          showcase,
          onStatus: setStatus,
          onHoverLayer: showcase
            ? undefined
            : (key) => {
                if (store.getState().activeLayer !== key) store.setActiveLayer(key);
              },
        },
        settingsRef.current,
      );
    } catch (err) {
      console.error('[ToothViewer3D] WebGL unavailable', err);
      setStatus('error');
      return;
    }
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [showcase, attempt]);

  // Tooth changes → new model.
  useEffect(() => {
    engineRef.current?.setTooth(tooth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tooth.fdi, tooth.kind, tooth.dentition, attempt]);

  // Store → engine (interactive only; the showcase ignores the store).
  useEffect(() => {
    if (showcase) {
      engineRef.current?.update({ reducedMotion });
      return;
    }
    engineRef.current?.update({ ...viewer, layers, activeLayer, reducedMotion });
  }, [showcase, viewer, layers, activeLayer, reducedMotion]);

  return (
    <div ref={hostRef} className={['tv3d', showcase ? 'tv3d--showcase' : '', className].filter(Boolean).join(' ')}>
      {(status === 'loading' || status === 'busy') && (
        <div className={status === 'loading' ? 'tv3d__status' : 'tv3d__status tv3d__status--busy'} role="status">
          <span className="tv3d__spinner" aria-hidden="true" />
          {status === 'loading' ? 'Se generează modelul 3D…' : 'Se recalculează secțiunea…'}
        </div>
      )}
      {status === 'error' && (
        <div className="tv3d__error" role="alert">
          <p>Modelul 3D nu a putut fi afișat.</p>
          <button type="button" className="btn btn-sm" onClick={() => setAttempt((n) => n + 1)}>
            Reîncearcă
          </button>
        </div>
      )}
    </div>
  );
}
