/**
 * Engine of the single-tooth viewer (docs/SPEC.md §6.4), kept free of React.
 *
 *  - layered solids from `meshLayeredTooth`, one material per layer, fading in/out when toggled;
 *  - x-ray mode: hard and supporting tissues turn into a fresnel glow, pulp / nerves / vessels shine through;
 *  - section: solids are re-meshed with capped faces (debounced); while the slider moves, clipping planes preview it;
 *  - the camera turns towards the cut face (buccolingual ⇒ from +X, mesiodistal ⇒ from +Z);
 *  - hovering a layer reports it (store.setActiveLayer), the active layer glows and gets a floating label.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { LayerKey, Tooth } from '../types';
import type { CutMode } from '../state/store';
import { cutPlaneFor, meshLayeredTooth, toShapeInput, type CutPlane, type LayeredToothResult, type SolidLayerKey, type ToothShapeInput } from './geometry';
import { bundleMaterial, geometryOf, mergeGeometries, solidMaterial, tubeOf, xrayMaterial } from './meshes';
import { LAYER_COLORS, LAYER_LABELS } from './palette';
import { Stage } from './stage';

type PartKey = SolidLayerKey | 'nerves' | 'arteries' | 'veins';

interface Part {
  key: PartKey;
  layer: LayerKey;
  mesh: THREE.Mesh;
  solid: THREE.Material;
  xray: THREE.ShaderMaterial | null;
  baseOpacity: number;
  opacity: number;
}

export interface ViewerSettings {
  layers: Record<LayerKey, boolean>;
  activeLayer: LayerKey | null;
  xray: boolean;
  cut: CutMode;
  cutOffset: number;
  autoRotate: boolean;
  reducedMotion: boolean;
}

export interface ToothViewerOptions {
  showcase: boolean;
  onHoverLayer?: (key: LayerKey | null) => void;
  onStatus?: (status: 'loading' | 'ready' | 'busy' | 'error') => void;
}

const LAYER_OF: Record<PartKey, LayerKey> = {
  gingiva: 'gingiva',
  bone: 'bone',
  pdl: 'pdl',
  cementum: 'cementum',
  enamel: 'enamel',
  dentin: 'dentin',
  pulp: 'pulp',
  nerves: 'nerves',
  arteries: 'vessels',
  veins: 'vessels',
};
const XRAY_LAYERS = new Set<PartKey>(['enamel', 'dentin', 'cementum', 'bone', 'gingiva', 'pdl']);
const XRAY_STRENGTH: Partial<Record<PartKey, number>> = { enamel: 0.9, dentin: 0.55, cementum: 0.5, bone: 0.28, gingiva: 0.35, pdl: 0.35 };

export class ToothViewerEngine {
  private stage: Stage;
  private controls: OrbitControls | null = null;
  private root = new THREE.Group();
  private parts = new Map<PartKey, Part>();
  private input: ToothShapeInput | null = null;
  private result: LayeredToothResult | null = null;
  private meshedCut: CutPlane | null = null;
  private meshedMode: CutMode | 'unset' = 'unset';
  private token = 0;
  private remeshTimer = 0;
  private settings: ViewerSettings;
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private raycaster = new THREE.Raycaster();
  private hoverRaf = 0;
  private hovered: LayerKey | null = null;
  private down: { x: number; y: number } | null = null;
  private userMoved = false;
  private baseAzimuth = 0;
  private label: HTMLDivElement;
  private fading = false;
  private disposed = false;

  private opts: ToothViewerOptions;

  constructor(host: HTMLElement, opts: ToothViewerOptions, initial: ViewerSettings) {
    this.opts = opts;
    this.settings = { ...initial };
    this.stage = new Stage(host, { alpha: true, fov: 30, envIntensity: opts.showcase ? 0.9 : 1 });
    this.stage.renderer.localClippingEnabled = true;
    this.stage.scene.add(this.root);
    const key = new THREE.DirectionalLight('#ffffff', 1.7);
    key.position.set(30, 50, 40);
    const rim = new THREE.DirectionalLight('#9fdcff', 0.9);
    rim.position.set(-40, 20, -30);
    this.stage.scene.add(key, rim, new THREE.AmbientLight('#b8c4dd', 0.25));

    this.label = document.createElement('div');
    this.label.className = 'tv3d__label';
    this.label.hidden = true;
    host.appendChild(this.label);

    if (!opts.showcase) {
      const c = new OrbitControls(this.stage.camera, this.stage.renderer.domElement);
      c.enableDamping = true;
      c.dampingFactor = 0.08;
      c.enablePan = false;
      c.rotateSpeed = 0.8;
      c.zoomSpeed = 0.8;
      c.addEventListener('change', () => this.stage.invalidate());
      c.addEventListener('start', () => {
        this.userMoved = true;
        this.stage.invalidate();
      });
      this.controls = c;
      const el = this.stage.renderer.domElement;
      el.addEventListener('pointermove', this.onPointerMove);
      el.addEventListener('pointerleave', this.onPointerLeave);
      el.addEventListener('pointerdown', this.onPointerDown);
      el.addEventListener('pointerup', this.onPointerUp);
      el.addEventListener('dblclick', this.onDoubleClick);
    }
    this.stage.onFrame = (dt, t) => this.frame(dt, t);
  }

  // ------------------------------------------------------------------------------------------- public API

  setTooth(tooth: Tooth): void {
    this.input = toShapeInput(tooth);
    this.userMoved = false;
    this.remesh(true);
  }

  update(next: Partial<ViewerSettings>): void {
    const prev = this.settings;
    this.settings = { ...prev, ...next };
    const s = this.settings;
    if (s.xray !== prev.xray) this.applyMaterials();
    if (s.activeLayer !== prev.activeLayer) this.applyHighlight();
    if (s.layers !== prev.layers) this.startFade();
    if (s.autoRotate !== prev.autoRotate) this.userMoved = false;
    if (!this.opts.showcase && (s.cut !== prev.cut || s.cutOffset !== prev.cutOffset)) {
      if (s.cut !== prev.cut) {
        this.userMoved = false;
        this.remesh(true);
      } else {
        this.previewCut();
        window.clearTimeout(this.remeshTimer);
        this.remeshTimer = window.setTimeout(() => this.remesh(false), 260);
      }
    }
    this.stage.invalidate();
  }

  /** Re-frames the camera on the current model. */
  resetCamera(): void {
    this.userMoved = false;
    this.frameCamera(true);
  }

  dispose(): void {
    this.disposed = true;
    window.clearTimeout(this.remeshTimer);
    cancelAnimationFrame(this.hoverRaf);
    const el = this.stage.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerleave', this.onPointerLeave);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('dblclick', this.onDoubleClick);
    this.controls?.dispose();
    for (const p of this.parts.values()) {
      p.solid.dispose();
      p.xray?.dispose();
    }
    this.label.remove();
    this.stage.dispose();
  }

  // ------------------------------------------------------------------------------------------- meshing

  private currentCut(): CutPlane | null {
    if (this.opts.showcase || !this.input || this.settings.cut === 'none') return null;
    return cutPlaneFor(this.settings.cut, this.settings.cutOffset, this.input);
  }

  private remesh(reframe: boolean): void {
    const input = this.input;
    if (!input) return;
    const token = ++this.token;
    const cut = this.currentCut();
    const mode = this.opts.showcase ? 'none' : this.settings.cut;
    this.opts.onStatus?.(this.result ? 'busy' : 'loading');
    meshLayeredTooth(input, {
      cut,
      includeSupport: !this.opts.showcase,
      resolution: this.stage.lowPower ? (this.opts.showcase ? 0.3 : 0.32) : this.opts.showcase ? 0.22 : 0.25,
    }).then(
      (res) => {
        if (this.disposed || token !== this.token) return;
        const modeChanged = mode !== this.meshedMode;
        this.result = res;
        this.meshedCut = cut;
        this.meshedMode = mode;
        this.build(res);
        if (reframe || modeChanged) this.frameCamera(true);
        this.opts.onStatus?.('ready');
        this.stage.invalidate();
      },
      (err) => {
        if (this.disposed || token !== this.token) return;
        console.error('[ToothViewer3D]', err);
        this.opts.onStatus?.('error');
      },
    );
  }

  private build(res: LayeredToothResult): void {
    // Dispose the previous geometries, keep the materials (re-used).
    const oldMaterials = new Map<PartKey, Part>();
    for (const p of this.parts.values()) {
      p.mesh.geometry.dispose();
      this.root.remove(p.mesh);
      oldMaterials.set(p.key, p);
    }
    this.parts.clear();

    const add = (key: PartKey, geo: THREE.BufferGeometry, order: number) => {
      const old = oldMaterials.get(key);
      const solid = old?.solid ?? this.makeSolidMaterial(key);
      const xray = old?.xray ?? (XRAY_LAYERS.has(key) ? xrayMaterial(LAYER_COLORS[LAYER_OF[key]], XRAY_STRENGTH[key] ?? 0.5) : null);
      const mesh = new THREE.Mesh(geo, solid);
      mesh.renderOrder = order;
      mesh.userData.part = key;
      this.root.add(mesh);
      const visible = this.settings.layers[LAYER_OF[key]] || this.opts.showcase;
      const baseOpacity = (solid as THREE.MeshPhysicalMaterial).opacity ?? 1;
      this.parts.set(key, { key, layer: LAYER_OF[key], mesh, solid, xray, baseOpacity, opacity: old ? old.opacity : visible ? 1 : 0 });
    };

    const order: SolidLayerKey[] = ['dentin', 'cementum', 'enamel', 'pdl', 'bone', 'gingiva', 'pulp'];
    order.forEach((k, i) => {
      const m = res.solids[k];
      if (m) add(k, geometryOf(m), k === 'pulp' ? 20 : i);
    });
    const tubes = (lines: typeof res.nerves, key: PartKey, order: number) => {
      const geos = lines.map((l) => tubeOf(l, 8)).filter((g): g is THREE.BufferGeometry => g !== null);
      if (geos.length) add(key, mergeGeometries(geos), order);
    };
    tubes(res.nerves, 'nerves', 12);
    tubes(res.arteries, 'arteries', 11);
    tubes(res.veins, 'veins', 11);

    this.applyMaterials();
    this.applyHighlight();
    this.applyClipping(false);
    this.startFade();
  }

  private makeSolidMaterial(key: PartKey): THREE.Material {
    if (key === 'nerves') return bundleMaterial('nerve');
    if (key === 'arteries') return bundleMaterial('artery');
    if (key === 'veins') return bundleMaterial('vein');
    return solidMaterial(key);
  }

  // ------------------------------------------------------------------------------------------- appearance

  private get xrayOn(): boolean {
    return this.opts.showcase || this.settings.xray;
  }

  private applyMaterials(): void {
    for (const p of this.parts.values()) {
      const useXray = this.xrayOn && p.xray !== null;
      p.mesh.material = useXray ? p.xray! : p.solid;
      if (p.key === 'pulp') {
        const m = p.solid as THREE.MeshPhysicalMaterial;
        m.emissive.set(LAYER_COLORS.pulp).multiplyScalar(this.xrayOn ? 0.55 : 0.18);
        m.opacity = this.xrayOn ? 0.8 : 0.62;
        p.baseOpacity = m.opacity;
      }
      if (p.key === 'nerves') (p.solid as THREE.MeshStandardMaterial).emissiveIntensity = this.xrayOn ? 1.1 : 0.55;
    }
    this.applyClipping(false);
    this.stage.invalidate();
  }

  private applyHighlight(): void {
    const active = this.opts.showcase ? null : this.settings.activeLayer;
    for (const p of this.parts.values()) {
      const on = active !== null && p.layer === active;
      if (p.xray) p.xray.uniforms.uStrength.value = (XRAY_STRENGTH[p.key] ?? 0.5) * (on ? 2.2 : 1);
      const m = p.solid as THREE.MeshStandardMaterial;
      if (p.key !== 'pulp' && p.key !== 'nerves' && p.key !== 'arteries' && p.key !== 'veins' && 'emissive' in m) {
        m.emissive.set(on ? LAYER_COLORS[p.layer] : '#000000').multiplyScalar(on ? 0.32 : 0);
      }
      if (p.key === 'arteries' || p.key === 'veins') m.emissiveIntensity = on ? 0.8 : 0.28;
    }
    this.updateLabel();
    this.stage.invalidate();
  }

  private startFade(): void {
    this.fading = true;
    this.stage.invalidate();
  }

  private stepFade(dt: number): boolean {
    if (!this.fading) return false;
    let moving = false;
    const k = this.settings.reducedMotion ? 1 : Math.min(1, dt * 9);
    for (const p of this.parts.values()) {
      const target = this.opts.showcase || this.settings.layers[p.layer] ? 1 : 0;
      p.opacity += (target - p.opacity) * k;
      if (Math.abs(target - p.opacity) < 0.01) p.opacity = target;
      else moving = true;
      p.mesh.visible = p.opacity > 0.005;
      if (p.mesh.material === p.xray && p.xray) p.xray.uniforms.uOpacity.value = p.opacity;
      else {
        const m = p.solid;
        const alpha = p.opacity * p.baseOpacity;
        m.transparent = alpha < 0.999;
        m.opacity = alpha;
        m.depthWrite = !m.transparent;
      }
    }
    this.fading = moving;
    return moving;
  }

  // ------------------------------------------------------------------------------------------- cut

  private worldClipPlane(cut: CutPlane): THREE.Plane {
    return this.clipPlane.set(new THREE.Vector3(-cut.normal[0], -cut.normal[1], -cut.normal[2]), cut.offset);
  }

  /** Tubes are always clipped at the cut; solids only during the slider preview. */
  private applyClipping(preview: boolean): void {
    const cut = this.opts.showcase ? null : preview ? this.currentCut() : this.meshedCut;
    const planes = cut ? [this.worldClipPlane(cut)] : [];
    for (const p of this.parts.values()) {
      const tube = p.key === 'nerves' || p.key === 'arteries' || p.key === 'veins';
      const mats = [p.solid, p.xray].filter((m): m is THREE.Material => m !== null);
      for (const m of mats) {
        m.clippingPlanes = tube || preview ? planes : [];
        m.side = preview && !tube ? THREE.DoubleSide : p.xray && m === p.xray ? THREE.DoubleSide : THREE.FrontSide;
        m.needsUpdate = true;
      }
    }
  }

  private previewCut(): void {
    this.applyClipping(true);
    this.stage.invalidate();
  }

  // ------------------------------------------------------------------------------------------- camera

  private frameCamera(instant: boolean): void {
    const res = this.result;
    if (!res) return;
    const box = new THREE.Box3();
    for (const p of this.parts.values()) {
      if (p.key === 'nerves' || p.key === 'arteries' || p.key === 'veins') continue;
      p.mesh.geometry.computeBoundingBox();
      box.union(p.mesh.geometry.boundingBox!);
    }
    if (box.isEmpty()) box.set(new THREE.Vector3(-5, res.apexY, -5), new THREE.Vector3(5, res.crownTipY, 5));
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z) * 0.5 * (this.opts.showcase ? 1.05 : 1.12);
    const cam = this.stage.camera;
    const fit = radius / Math.sin(THREE.MathUtils.degToRad(cam.fov) / 2);
    const dist = Math.max(fit, (radius / Math.sin(THREE.MathUtils.degToRad(cam.fov) / 2)) / Math.min(1, cam.aspect));
    const cut = this.opts.showcase ? 'none' : this.settings.cut;
    // Look at the cut face (slightly from above and from the side so the depth reads).
    const dir =
      cut === 'buccolingual'
        ? new THREE.Vector3(1, 0.22, 0.32)
        : cut === 'mesiodistal'
          ? new THREE.Vector3(0.32, 0.22, 1)
          : new THREE.Vector3(0.55, 0.25, 1);
    dir.normalize();
    this.baseAzimuth = Math.atan2(dir.x, dir.z);
    cam.position.copy(center).addScaledVector(dir, dist);
    cam.near = Math.max(0.5, dist - radius * 3);
    cam.far = dist + radius * 4;
    cam.updateProjectionMatrix();
    cam.lookAt(center);
    if (this.controls) {
      this.controls.target.copy(center);
      this.controls.minDistance = dist * 0.35;
      this.controls.maxDistance = dist * 2.4;
      this.controls.update();
    }
    if (instant) this.stage.invalidate();
  }

  private autoRotate(dt: number, t: number): boolean {
    const s = this.settings;
    if (s.reducedMotion || this.userMoved) return false;
    const cam = this.stage.camera;
    if (this.opts.showcase) {
      this.root.rotation.y += dt * 0.35;
      return true;
    }
    if (!s.autoRotate || !this.controls) return false;
    const target = this.controls.target;
    const off = cam.position.clone().sub(target);
    const sph = new THREE.Spherical().setFromVector3(off);
    // With a section: sway around the cut face; without: full turn.
    sph.theta = s.cut === 'none' ? sph.theta + dt * 0.35 : this.baseAzimuth + Math.sin(t * 0.45) * 0.55;
    off.setFromSpherical(sph);
    cam.position.copy(target).add(off);
    cam.lookAt(target);
    return true;
  }

  // ------------------------------------------------------------------------------------------- frame

  private frame(dt: number, t: number): boolean {
    const a = this.stepFade(dt);
    const b = this.autoRotate(dt, t);
    const c = this.controls ? this.controls.update() : false;
    this.updateLabel();
    return a || b || c;
  }

  private updateLabel(): void {
    const active = this.opts.showcase ? null : this.settings.activeLayer;
    const anchor = active && this.result?.anchors[active];
    if (!active || !anchor || !this.settings.layers[active]) {
      this.label.hidden = true;
      return;
    }
    const p = this.root.localToWorld(new THREE.Vector3(anchor[0], anchor[1], anchor[2]));
    const s = this.stage.project(p);
    if (!s) {
      this.label.hidden = true;
      return;
    }
    this.label.hidden = false;
    this.label.textContent = LAYER_LABELS[active];
    this.label.style.setProperty('--c', LAYER_COLORS[active]);
    this.label.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
  }

  // ------------------------------------------------------------------------------------------- picking

  private pick(e: PointerEvent): LayerKey | null {
    const ndc = this.stage.ndc(e);
    if (!ndc) return null;
    this.raycaster.setFromCamera(ndc, this.stage.camera);
    const meshes = [...this.parts.values()].filter((p) => p.mesh.visible && p.opacity > 0.5).map((p) => p.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    const cut = this.meshedCut;
    for (const h of hits) {
      if (cut && h.point.x * cut.normal[0] + h.point.y * cut.normal[1] + h.point.z * cut.normal[2] > cut.offset + 0.05) continue;
      const key = h.object.userData.part as PartKey;
      // In x-ray mode the glass layers do not catch the pointer: the bright inner structures do.
      if (this.xrayOn && XRAY_LAYERS.has(key)) continue;
      return LAYER_OF[key];
    }
    return null;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.down) return;
    cancelAnimationFrame(this.hoverRaf);
    this.hoverRaf = requestAnimationFrame(() => {
      const key = this.pick(e);
      if (key !== this.hovered) {
        this.hovered = key;
        this.stage.renderer.domElement.style.cursor = key ? 'pointer' : 'grab';
        this.opts.onHoverLayer?.(key);
      }
    });
  };

  private onPointerLeave = (): void => {
    cancelAnimationFrame(this.hoverRaf);
    if (this.hovered !== null) {
      this.hovered = null;
      this.opts.onHoverLayer?.(null);
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.down = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    const d = this.down;
    this.down = null;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) {
      const key = this.pick(e);
      if (key) this.opts.onHoverLayer?.(key);
    }
  };

  private onDoubleClick = (): void => this.resetCamera();
}
