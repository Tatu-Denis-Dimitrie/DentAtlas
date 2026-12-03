/**
 * Stage: one WebGL renderer + scene + camera bound to a container element (docs/SPEC.md §6.6).
 *  - fills the container and follows its size (ResizeObserver);
 *  - renders on demand: `invalidate()` requests a frame, `onFrame` may return true to keep animating;
 *  - pauses while off-screen (IntersectionObserver) or while the tab is hidden;
 *  - `dispose()` frees every GPU resource of the scene and the renderer.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareRenderer, knownSoftwareRenderer } from './gpu';

export interface StageOptions {
  /** Transparent background (the page shows through). */
  alpha?: boolean;
  fov?: number;
  /** Environment light intensity (RoomEnvironment). */
  envIntensity?: number;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly container: HTMLElement;
  /** Called before each render with the elapsed time (s); return true to request another frame. */
  onFrame: ((dt: number, time: number) => boolean) | null = null;
  /** Called after every resize. */
  onResize: (() => void) | null = null;
  /** Software WebGL (no GPU): cheaper settings everywhere. */
  readonly lowPower: boolean;
  private resizeRaf = 0;
  private lastRender = 0;

  private raf = 0;
  private last = 0;
  private visible = true;
  private disposed = false;
  private resizeObs: ResizeObserver;
  private interObs: IntersectionObserver | null = null;
  private bodyObs: MutationObserver | null = null;
  private readonly onVisibility = () => this.invalidate();
  width = 1;
  height = 1;

  constructor(container: HTMLElement, opts: StageOptions = {}) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: knownSoftwareRenderer() !== true, alpha: opts.alpha ?? false, powerPreference: 'high-performance' });
    this.lowPower = detectSoftwareRenderer(this.renderer.getContext());
    this.renderer.setPixelRatio(this.lowPower ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    if (opts.alpha) this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(env, 0.04, 0.1, 100, { size: this.lowPower ? 64 : 128 }).texture;
    this.scene.environmentIntensity = opts.envIntensity ?? 1;
    env.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose?.();
    });
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(opts.fov ?? 32, 1, 0.5, 2000);
    // Coalesce bursts of size changes (layout settling, fonts) into one resize per frame.
    this.resizeObs = new ResizeObserver(() => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.resize();
      });
    });
    this.resizeObs.observe(container);
    if (typeof IntersectionObserver !== 'undefined') {
      this.interObs = new IntersectionObserver((entries) => {
        this.visible = entries.some((e) => e.isIntersecting);
        if (this.visible) this.invalidate();
      });
      this.interObs.observe(container);
    }
    document.addEventListener('visibilitychange', this.onVisibility);
    // A modal overlay (tooth drawer, mobile menu) locks the page scroll: stages behind it pause meanwhile.
    this.bodyObs = new MutationObserver(() => this.invalidate());
    this.bodyObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    this.resize();
  }

  /** True while a modal overlay covers this stage. */
  private get covered(): boolean {
    return document.body.classList.contains('no-scroll') && !this.container.closest('[role="dialog"]');
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.onResize?.();
    this.invalidate();
  }

  /** Requests a frame (no-op while one is pending, off-screen or hidden). */
  invalidate(): void {
    if (this.disposed || this.raf) return;
    if (!this.visible || document.hidden || this.covered) return;
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private frame(t: number): void {
    this.raf = 0;
    if (this.disposed) return;
    const time = t / 1000;
    // Software rendering: cap continuous animations at ~20 fps so the page stays responsive.
    if (this.lowPower && this.last && time - this.lastRender < 0.05) {
      this.invalidate();
      return;
    }
    const dt = this.last ? Math.min(0.1, time - this.last) : 1 / 60;
    this.last = time;
    this.lastRender = time;
    const again = this.onFrame?.(dt, time) ?? false;
    this.renderer.render(this.scene, this.camera);
    if (again) this.invalidate();
    else this.last = 0;
  }

  /** Normalised device coordinates of a pointer event (or null when outside the canvas). */
  ndc(e: { clientX: number; clientY: number }): THREE.Vector2 | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = -((e.clientY - r.top) / r.height) * 2 + 1;
    if (x < -1 || x > 1 || y < -1 || y > 1) return null;
    return new THREE.Vector2(x, y);
  }

  /** Screen position (px, relative to the container) of a world point; null when behind the camera. */
  project(p: THREE.Vector3): { x: number; y: number } | null {
    const v = p.clone().project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.resizeRaf);
    this.resizeObs.disconnect();
    this.interObs?.disconnect();
    this.bodyObs?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    disposeObject(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** Disposes geometries, materials and textures of an object tree (shared resources may be disposed twice: harmless). */
export function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
  });
}
