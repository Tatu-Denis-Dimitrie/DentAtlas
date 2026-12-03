/**
 * Lazily loaded 3D / canvas components (docs/SPEC.md §3: heavy components load lazily so the landing page appears
 * instantly). Wrap them in <Suspense> with a skeleton fallback and in an <ErrorBoundary>.
 */
import { lazy } from 'react';

const loadArchCanvas = () => import('../three/ArchCanvas');
const loadToothViewer3D = () => import('../three/ToothViewer3D');
const loadToothSection2D = () => import('../three/ToothSection2D');

export const LazyArchCanvas = lazy(loadArchCanvas);
export const LazyToothViewer3D = lazy(loadToothViewer3D);
export const LazyToothSection2D = lazy(loadToothSection2D);

let drawerWarm = false;

/** Starts downloading the detail-drawer chunks in the background (e.g. on the first tooth hover). */
export function preloadDrawerChunks(): void {
  if (drawerWarm) return;
  drawerWarm = true;
  loadToothViewer3D().catch(() => {
    drawerWarm = false;
  });
  loadToothSection2D().catch(() => {
    drawerWarm = false;
  });
}
