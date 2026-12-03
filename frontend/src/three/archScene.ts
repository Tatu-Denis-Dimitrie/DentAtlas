/**
 * Engine of the arch explorer (docs/SPEC.md §6.3), kept free of React.
 *
 * World frame: +X = patient's left (viewer's right in the front view), +Y = up, +Z = anterior (towards the viewer).
 * Teeth are laid out contiguously (by their mesiodistal width) along a parabolic arch per jaw, oriented with the buccal
 * surface outwards and the mesial surface towards the midline; left teeth get a mirrored placement automatically
 * (negative determinant). The upper arch is wider (overjet) and overlaps the lower one (overbite); incisors are tilted.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { NumberingSystem, Tooth, ToothType } from '../types';
import type { ArchViewPreset } from '../state/store';
import { toothNumber } from '../lib/teeth';
import { meshToothSurface, toShapeInput } from './geometry';
import { geometryOf } from './meshes';
import { GUM_COLOR, HIGHLIGHT_COLOR, TOOTH_SURFACE_COLOR, TYPE_COLORS } from './palette';
import { Stage } from './stage';

export interface ArchSettings {
  selectedFdi: number | null;
  hoveredFdi: number | null;
  typeFilter: ToothType | 'all';
  numbering: NumberingSystem;
  showGums: boolean;
  showLabels: boolean;
  jawOpen: number;
  view: ArchViewPreset;
  viewNonce: number;
  reducedMotion: boolean;
}

export interface ArchCallbacks {
  onHover: (fdi: number | null) => void;
  onSelect: (fdi: number) => void;
  onStatus?: (status: 'loading' | 'ready' | 'error') => void;
}

interface ToothObj {
  tooth: Tooth;
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  /** Placement without animation offsets. */
  basis: THREE.Matrix4;
  occlusal: THREE.Vector3;
  base: THREE.Vector3;
  /** Crown tip in world space (label anchor), before lift. */
  tip: THREE.Vector3;
  order: number;
  appear: number;
  lift: number;
  glow: number;
  dim: number;
  label: HTMLSpanElement;
  ready: boolean;
}

/**
 * Bonwill–Hawley style arch form, parameterised by arc length from the midline (left half, x ≥ 0):
 * a circular anterior segment (incisors, canine) continued by a straight, posteriorly diverging segment.
 */
interface ArchCurve {
  /** Radius of the anterior arc and its length (mm). */
  r: number;
  l1: number;
  z0: number;
}

const GAP = 0.12;
const HINGE = new THREE.Vector3(0, 6, -46);
const MAX_OPEN = 0.42;

function makeCurve(r: number, l1: number, z0: number): ArchCurve {
  return { r, l1, z0 };
}

/** Point (x ≥ 0, z) and unit tangent (pointing away from the midline) at arc length `s`. */
function curvePoint(c: ArchCurve, s: number): { x: number; z: number; tx: number; tz: number } {
  if (s <= c.l1) {
    const th = s / c.r;
    return { x: c.r * Math.sin(th), z: c.z0 + c.r * (Math.cos(th) - 1), tx: Math.cos(th), tz: -Math.sin(th) };
  }
  const th = c.l1 / c.r;
  const d = s - c.l1;
  const tx = Math.cos(th);
  const tz = -Math.sin(th);
  return { x: c.r * Math.sin(th) + d * tx, z: c.z0 + c.r * (Math.cos(th) - 1) + d * tz, tx, tz };
}

/** Placement frame on one side (sign = +1 patient's left, −1 right): position, mesial and buccal directions. */
function frameAt(c: ArchCurve, s: number, sign: number) {
  const p = curvePoint(c, s);
  return {
    x: sign * p.x,
    z: p.z,
    mesial: new THREE.Vector3(-sign * p.tx, 0, -p.tz).normalize(),
    buccal: new THREE.Vector3(-sign * p.tz, 0, p.tx).normalize(),
  };
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export class ArchEngine {
  private stage: Stage;
  private controls: OrbitControls;
  private upper = new THREE.Group();
  private lowerPivot = new THREE.Group();
  private lower = new THREE.Group();
  private gums: THREE.Mesh[] = [];
  private gumMaterial: THREE.MeshStandardMaterial;
  private gumMaterialLower: THREE.MeshStandardMaterial;
  /** Per-jaw visibility (occlusal views hide the opposite arch). */
  private jawFade = { upper: 1, lower: 1 };
  private teeth = new Map<number, ToothObj>();
  private geometries = new Map<string, Promise<THREE.BufferGeometry>>();
  private settings: ArchSettings;
  private labels: HTMLDivElement;
  private raycaster = new THREE.Raycaster();
  private hoverRaf = 0;
  private down: { x: number; y: number } | null = null;
  private jaw = 0;
  private gumOpacity = 1;
  private cam: { from: THREE.Vector3; to: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number } | null = null;
  private lastNonce = -1;
  private fitRadius = 40;
  /** Half extents of the whole layout (x, y, z) and its centre. */
  private extent = new THREE.Vector3(34, 24, 22);
  private centre = new THREE.Vector3(0, 0, -16);
  private token = 0;
  private disposed = false;
  private clock = 0;

  private cb: ArchCallbacks;

  constructor(host: HTMLElement, cb: ArchCallbacks, initial: ArchSettings) {
    this.cb = cb;
    this.settings = { ...initial };
    this.stage = new Stage(host, { alpha: true, fov: 30, envIntensity: 1.1 });
    this.stage.renderer.toneMappingExposure = 1.22;
    const s = this.stage.scene;
    const key = new THREE.DirectionalLight('#ffffff', 1.7);
    key.position.set(40, 80, 90);
    const front = new THREE.DirectionalLight('#fff7ea', 0.9);
    front.position.set(0, 10, 120);
    s.add(front);
    const fill = new THREE.DirectionalLight('#a7e9ff', 0.55);
    fill.position.set(-70, -20, 40);
    const back = new THREE.DirectionalLight('#c4b5fd', 0.6);
    back.position.set(0, 40, -90);
    s.add(key, fill, back, new THREE.AmbientLight('#aab6cf', 0.22));

    this.lowerPivot.position.copy(HINGE);
    this.lower.position.copy(HINGE).multiplyScalar(-1);
    this.lowerPivot.add(this.lower);
    s.add(this.upper, this.lowerPivot);

    this.gumMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(GUM_COLOR),
      roughness: 0.4,
      emissive: new THREE.Color('#5a1f2a'),
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.gumMaterialLower = this.gumMaterial.clone();

    this.labels = document.createElement('div');
    this.labels.className = 'arch__labels';
    host.appendChild(this.labels);

    const c = new OrbitControls(this.stage.camera, this.stage.renderer.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.rotateSpeed = 0.7;
    c.zoomSpeed = 0.8;
    c.minPolarAngle = 0.02;
    c.maxPolarAngle = Math.PI - 0.02;
    c.addEventListener('change', () => this.stage.invalidate());
    c.addEventListener('start', () => {
      this.cam = null;
      this.stage.invalidate();
    });
    this.controls = c;

    const el = this.stage.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('pointerleave', this.onPointerLeave);
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);
    this.stage.onFrame = (dt) => this.frame(dt);
    this.stage.onResize = () => {
      if (!this.cam) this.applyView(this.settings.view, true);
    };
    this.jaw = this.settings.jawOpen;
  }

  // ------------------------------------------------------------------------------------------- public API

  setTeeth(teeth: Tooth[]): void {
    const token = ++this.token;
    // Remove the previous dentition.
    for (const t of this.teeth.values()) {
      t.mesh.removeFromParent();
      t.material.dispose();
      t.label.remove();
    }
    this.teeth.clear();
    for (const g of this.gums) {
      g.geometry.dispose();
      g.removeFromParent();
    }
    this.gums = [];
    if (teeth.length === 0) return;

    const upperTeeth = teeth.filter((t) => t.jaw === 'upper');
    const lowerTeeth = teeth.filter((t) => t.jaw === 'lower');
    const primary = teeth[0].dentition === 'primary';
    const upperCurve = primary ? makeCurve(14, 15.5, 0) : makeCurve(20, 22, 0);
    const lowerCurve = primary ? makeCurve(12.5, 13.5, -2.6) : makeCurve(18, 20, -4.2);
    const placed = [...this.layoutJaw(upperTeeth, upperCurve, true), ...this.layoutJaw(lowerTeeth, lowerCurve, false)];
    this.buildGums(placed.filter((p) => p.tooth.jaw === 'upper'), upperCurve, true);
    this.buildGums(placed.filter((p) => p.tooth.jaw === 'lower'), lowerCurve, false);

    // Extents of the layout (crowns + roots of both jaws).
    const box = new THREE.Box3();
    for (const p of placed) {
      const d = p.tooth.dimensions;
      const w = d.mesiodistal / 2 + 1.5;
      box.expandByPoint(new THREE.Vector3(p.base.x - w, p.base.y, p.base.z - w));
      box.expandByPoint(new THREE.Vector3(p.base.x + w, p.base.y, p.base.z + w));
      box.expandByPoint(p.base.clone().addScaledVector(p.occlusal, d.crownHeight));
      box.expandByPoint(p.base.clone().addScaledVector(p.occlusal, -d.rootLength - 1.5));
    }
    box.getCenter(this.centre);
    box.getSize(this.extent).multiplyScalar(0.5);
    this.fitRadius = this.extent.length();

    this.cb.onStatus?.('loading');
    let pending = placed.length;
    for (const p of placed) {
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(primary ? TOOTH_SURFACE_COLOR.primary : TOOTH_SURFACE_COLOR.permanent),
        roughness: 0.3,
        clearcoat: 0.55,
        clearcoatRoughness: 0.3,
        emissive: new THREE.Color(HIGHLIGHT_COLOR),
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.matrixAutoUpdate = false;
      mesh.userData.fdi = p.tooth.fdi;
      mesh.visible = false;
      (p.tooth.jaw === 'upper' ? this.upper : this.lower).add(mesh);
      const label = document.createElement('span');
      label.className = 'arch__label';
      label.dataset.fdi = String(p.tooth.fdi);
      label.hidden = true;
      this.labels.appendChild(label);
      const obj: ToothObj = { ...p, mesh, material, label, appear: 0, lift: 0, glow: 0, dim: 0, ready: false };
      this.teeth.set(p.tooth.fdi, obj);
      this.geometryFor(p.tooth).then(
        (geo) => {
          if (this.disposed || token !== this.token) return;
          mesh.geometry = geo;
          obj.ready = true;
          mesh.visible = true;
          if (--pending === 0) this.cb.onStatus?.('ready');
          this.stage.invalidate();
        },
        (err) => {
          console.error('[ArchCanvas]', err);
          if (token === this.token) this.cb.onStatus?.('error');
        },
      );
    }
    this.updateLabels();
    this.applyView(this.settings.view, true);
    this.stage.invalidate();
  }

  update(next: Partial<ArchSettings>): void {
    const prev = this.settings;
    this.settings = { ...prev, ...next };
    const s = this.settings;
    if (s.viewNonce !== this.lastNonce) {
      this.lastNonce = s.viewNonce;
      if (prev.viewNonce !== s.viewNonce) this.applyView(s.view, s.reducedMotion);
    }
    if (s.numbering !== prev.numbering || s.showLabels !== prev.showLabels) this.updateLabels();
    this.stage.invalidate();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.hoverRaf);
    const el = this.stage.renderer.domElement;
    el.removeEventListener('pointermove', this.onPointerMove);
    el.removeEventListener('pointerleave', this.onPointerLeave);
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    this.gumMaterial.dispose();
    this.gumMaterialLower.dispose();
    for (const t of this.teeth.values()) t.material.dispose();
    for (const p of this.geometries.values()) p.then((g) => g.dispose(), () => undefined);
    this.labels.remove();
    this.stage.dispose();
  }

  // ------------------------------------------------------------------------------------------- layout

  private geometryFor(tooth: Tooth): Promise<THREE.BufferGeometry> {
    const input = toShapeInput(tooth);
    let p = this.geometries.get(input.key);
    if (!p) {
      p = meshToothSurface(input, this.stage.lowPower ? { resolution: 0.5 } : undefined).then((res) => geometryOf(res.mesh));
      this.geometries.set(input.key, p);
    }
    return p;
  }

  private layoutJaw(teeth: Tooth[], curve: ArchCurve, upper: boolean) {
    const out: Omit<ToothObj, 'mesh' | 'material' | 'label' | 'appear' | 'lift' | 'glow' | 'dim' | 'ready'>[] = [];
    for (const side of ['right', 'left'] as const) {
      const row = teeth.filter((t) => t.side === side).sort((a, b) => a.position - b.position);
      let len = GAP / 2;
      for (const t of row) {
        const w = t.dimensions.mesiodistal;
        const center = len + w / 2;
        len += w + GAP;
        const sign = side === 'left' ? 1 : -1;
        const f = frameAt(curve, center, sign);
        const X = f.x;
        const z = f.z;
        const mesial = f.mesial;
        const buccal = f.buccal;
        const occlusal = new THREE.Vector3(0, upper ? -1 : 1, 0);
        // Incisors are tilted labially (crown forward); the curve of Spee lifts the lower posterior teeth slightly.
        const tilt = t.type === 'incisor' ? (upper ? 0.24 : 0.12) : t.type === 'canine' ? (upper ? 0.12 : 0.06) : 0;
        if (tilt) {
          const q = new THREE.Quaternion().setFromAxisAngle(mesial, upper ? -sign * tilt : sign * tilt);
          occlusal.applyQuaternion(q);
          buccal.applyQuaternion(q);
        }
        const anterior = t.type === 'incisor' || t.type === 'canine';
        const overlap = anterior ? 1.0 : 0.35;
        const spee = upper ? 0 : Math.max(0, center - 22) * 0.035;
        const H = t.dimensions.crownHeight;
        const base = new THREE.Vector3(X, upper ? H - overlap : -H + overlap + spee, z);
        const basis = new THREE.Matrix4().makeBasis(mesial, occlusal, buccal);
        basis.setPosition(base);
        const tip = base.clone().addScaledVector(occlusal, H + 1.6);
        out.push({ tooth: t, basis, occlusal, base, tip, order: t.position });
      }
    }
    return out;
  }

  /** A translucent gum ribbon along the arch, with papillae between the teeth. */
  private buildGums(placed: { tooth: Tooth; base: THREE.Vector3; order: number }[], curve: ArchCurve, upper: boolean): void {
    if (placed.length === 0) return;
    const rows = (['right', 'left'] as const).map((side) =>
      placed.filter((p) => p.tooth.side === side).sort((a, b) => a.tooth.position - b.tooth.position),
    );
    const segs: { s0: number; s1: number; cej: number; bl: number; root: number }[] = [];
    let total = 0;
    for (const row of rows) {
      let len = GAP / 2;
      const list: typeof segs = [];
      for (const p of row) {
        const w = p.tooth.dimensions.mesiodistal;
        list.push({ s0: len, s1: len + w, cej: p.base.y, bl: p.tooth.dimensions.buccolingual, root: p.tooth.dimensions.rootLength });
        len += w + GAP;
      }
      total = Math.max(total, len);
      segs.push(...list);
    }
    const half = segs.length / 2;
    const right = segs.slice(0, half);
    const segAt = (sAbs: number) => {
      const list = right; // both sides are symmetric enough: use the right side's widths for the profile
      for (const sg of list) if (sAbs <= sg.s1 + GAP / 2) return sg;
      return list[list.length - 1];
    };
    const M = 220;
    const K = 28;
    const extent = total + 1.2;
    const pos: number[] = [];
    const vSign = upper ? -1 : 1;
    for (let i = 0; i <= M; i++) {
      const sSigned = -extent + (2 * extent * i) / M;
      const sAbs = Math.abs(sSigned);
      const sg = segAt(sAbs);
      const f = frameAt(curve, Math.min(sAbs, total), Math.sign(sSigned || 1));
      const X = f.x;
      const z = f.z;
      const n = f.buccal;
      // Scalloped margin: low at the tooth centre, high (papilla) between the teeth.
      const phase = sAbs < sg.s0 ? 1 : Math.min(1, Math.abs((sAbs - (sg.s0 + sg.s1) / 2) / ((sg.s1 - sg.s0) / 2)));
      const margin = 0.5 + 2.2 * phase * phase;
      const endFade = Math.min(1, (extent - sAbs) / 1.6);
      const hw = (sg.bl / 2 + 1.4) * (0.35 + 0.65 * Math.sqrt(Math.max(0, endFade)));
      const top = margin;
      const bottom = -(sg.root + 1.4);
      for (let k = 0; k < K; k++) {
        const a = (k / K) * Math.PI * 2;
        // Rounded-rectangle profile in (n, v): v from bottom to top.
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        const pw = Math.sign(cx) * Math.pow(Math.abs(cx), 0.55);
        const ph = Math.sign(cy) * Math.pow(Math.abs(cy), 0.55);
        const off = pw * hw;
        const v = (top + bottom) / 2 + ph * ((top - bottom) / 2) * (0.25 + 0.75 * Math.sqrt(Math.max(0, endFade)));
        pos.push(X + n.x * off, sg.cej + vSign * v, z + n.z * off);
      }
    }
    const idx: number[] = [];
    for (let i = 0; i < M; i++) {
      for (let k = 0; k < K; k++) {
        const a = i * K + k;
        const b = i * K + ((k + 1) % K);
        const c = (i + 1) * K + k;
        const d = (i + 1) * K + ((k + 1) % K);
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, upper ? this.gumMaterial : this.gumMaterialLower);
    mesh.renderOrder = 10;
    (upper ? this.upper : this.lower).add(mesh);
    this.gums.push(mesh);
  }

  // ------------------------------------------------------------------------------------------- camera

  private presetPose(view: ArchViewPreset): { pos: THREE.Vector3; target: THREE.Vector3 } {
    const cam = this.stage.camera;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const aspect = Math.max(0.35, cam.aspect);
    const e = this.extent;
    const c = this.centre;
    const target = c.clone();
    const dir = new THREE.Vector3();
    // Screen half extents (horizontal, vertical) and depth of the layout for this view.
    let sx = e.x;
    let sy = e.y;
    let depth = e.z;
    switch (view) {
      case 'upper':
        dir.set(0, -1, 0.04);
        sy = e.z;
        depth = e.y;
        target.y = c.y + e.y * 0.35;
        break;
      case 'lower':
        dir.set(0, 1, 0.04);
        sy = e.z;
        depth = e.y;
        target.y = c.y - e.y * 0.35;
        break;
      case 'right':
        dir.set(-1, 0.06, 0.1);
        sx = e.z;
        depth = e.x;
        break;
      case 'left':
        dir.set(1, 0.06, 0.1);
        sx = e.z;
        depth = e.x;
        break;
      default:
        dir.set(0, 0.08, 1);
        target.z = c.z + e.z * 0.5;
        depth = e.z * 0.5;
    }
    dir.normalize();
    const margin = 1.3;
    const dist = Math.max(sy / tan, sx / (tan * aspect)) * margin + depth;
    // The control bar covers the bottom of the stage: aim a little lower so the arches sit above it.
    if (view === 'front' || view === 'right' || view === 'left') target.y -= sy * 0.16;
    return { pos: target.clone().addScaledVector(dir, dist), target };
  }

  private applyView(view: ArchViewPreset, instant: boolean): void {
    const pose = this.presetPose(view);
    const cam = this.stage.camera;
    cam.near = 1;
    cam.far = 2000;
    cam.updateProjectionMatrix();
    if (instant) {
      this.cam = null;
      cam.position.copy(pose.pos);
      this.controls.target.copy(pose.target);
      this.controls.update();
    } else {
      this.cam = { from: cam.position.clone(), to: pose.pos, fromT: this.controls.target.clone(), toT: pose.target, t: 0 };
    }
    this.controls.minDistance = this.fitRadius * 1.1;
    this.controls.maxDistance = this.fitRadius * 6;
    this.stage.invalidate();
  }

  // ------------------------------------------------------------------------------------------- frame

  private frame(dt: number): boolean {
    let busy = false;
    this.clock += dt;
    const s = this.settings;
    const k = s.reducedMotion ? 1 : Math.min(1, dt * 10);

    // Camera transition.
    if (this.cam) {
      const c = this.cam;
      c.t = Math.min(1, c.t + dt / 0.85);
      const e = easeOut(c.t);
      this.stage.camera.position.lerpVectors(c.from, c.to, e);
      this.controls.target.lerpVectors(c.fromT, c.toT, e);
      if (c.t >= 1) this.cam = null;
      busy = true;
    }
    busy = this.controls.update() || busy;

    // Jaw opening.
    const jt = s.jawOpen;
    this.jaw += (jt - this.jaw) * k;
    if (Math.abs(jt - this.jaw) < 0.001) this.jaw = jt;
    else busy = true;
    this.lowerPivot.rotation.x = this.jaw * MAX_OPEN;

    // Occlusal views hide the opposite arch.
    for (const jaw of ['upper', 'lower'] as const) {
      const target = (s.view === 'upper' && jaw === 'lower') || (s.view === 'lower' && jaw === 'upper') ? 0 : 1;
      this.jawFade[jaw] += (target - this.jawFade[jaw]) * k;
      if (Math.abs(target - this.jawFade[jaw]) < 0.005) this.jawFade[jaw] = target;
      else busy = true;
    }

    // Gums.
    const gt = s.showGums ? 0.5 : 0;
    this.gumOpacity += (gt - this.gumOpacity) * k;
    if (Math.abs(gt - this.gumOpacity) < 0.005) this.gumOpacity = gt;
    else busy = true;
    this.gumMaterial.opacity = this.gumOpacity * this.jawFade.upper;
    this.gumMaterialLower.opacity = this.gumOpacity * this.jawFade.lower;
    for (const g of this.gums) g.visible = (g.material as THREE.Material).opacity > 0.01;

    // Teeth: entrance, hover lift, glow, type filter.
    for (const t of this.teeth.values()) {
      if (!t.ready) continue;
      const fdi = t.tooth.fdi;
      if (t.appear < 1) {
        const delay = t.order * 0.05;
        t.appear = s.reducedMotion ? 1 : Math.min(1, t.appear + dt / (0.55 + delay));
        busy = true;
      }
      const hovered = s.hoveredFdi === fdi;
      const selected = s.selectedFdi === fdi;
      const filtered = s.typeFilter !== 'all' && t.tooth.type !== s.typeFilter;
      const liftT = hovered ? 0.9 : selected ? 0.5 : 0;
      const glowT = selected ? 0.45 : hovered ? 0.32 : 0;
      const dimT = filtered ? 1 : 0;
      t.lift += (liftT - t.lift) * k;
      t.glow += (glowT - t.glow) * k;
      t.dim += (dimT - t.dim) * k;
      if (Math.abs(liftT - t.lift) > 0.002 || Math.abs(glowT - t.glow) > 0.002 || Math.abs(dimT - t.dim) > 0.002) busy = true;

      const a = easeOut(t.appear);
      const m = t.mesh.matrix.copy(t.basis);
      const drop = (1 - a) * 3.5;
      const off = t.occlusal.clone().multiplyScalar(t.lift - drop);
      m.elements[12] += off.x;
      m.elements[13] += off.y;
      m.elements[14] += off.z;
      t.mesh.matrixWorldNeedsUpdate = true;
      const mat = t.material;
      const typeTint = s.typeFilter !== 'all' && !filtered;
      mat.emissive.set(typeTint && t.glow < 0.05 ? TYPE_COLORS[t.tooth.type] : HIGHLIGHT_COLOR);
      mat.emissiveIntensity = Math.max(t.glow, typeTint ? 0.1 : 0);
      const opacity = a * (1 - 0.8 * t.dim) * this.jawFade[t.tooth.jaw];
      t.mesh.visible = opacity > 0.01;
      mat.opacity = opacity;
      mat.transparent = opacity < 0.999;
      mat.depthWrite = opacity > 0.5;
    }
    if (s.showLabels) this.positionLabels();
    return busy;
  }

  // ------------------------------------------------------------------------------------------- labels

  private updateLabels(): void {
    for (const t of this.teeth.values()) {
      t.label.textContent = toothNumber(t.tooth, this.settings.numbering);
      t.label.hidden = !this.settings.showLabels;
      t.label.title = t.tooth.name;
    }
    this.labels.classList.toggle('is-on', this.settings.showLabels);
    if (this.settings.showLabels) this.positionLabels();
  }

  private positionLabels(): void {
    const v = new THREE.Vector3();
    for (const t of this.teeth.values()) {
      v.copy(t.tip);
      if (t.tooth.jaw === 'lower') this.lower.localToWorld(v);
      const p = this.stage.project(v);
      if (!p) {
        t.label.hidden = true;
        continue;
      }
      t.label.hidden = this.jawFade[t.tooth.jaw] < 0.5;
      t.label.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
      t.label.classList.toggle('is-hot', this.settings.hoveredFdi === t.tooth.fdi || this.settings.selectedFdi === t.tooth.fdi);
      t.label.classList.toggle('is-dim', this.settings.typeFilter !== 'all' && t.tooth.type !== this.settings.typeFilter);
    }
  }

  // ------------------------------------------------------------------------------------------- picking

  private pick(e: PointerEvent): number | null {
    const ndc = this.stage.ndc(e);
    if (!ndc) return null;
    this.raycaster.setFromCamera(ndc, this.stage.camera);
    const meshes = [...this.teeth.values()].filter((t) => t.ready && t.appear > 0.5 && this.jawFade[t.tooth.jaw] > 0.5).map((t) => t.mesh);
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    return hit ? (hit.object.userData.fdi as number) : null;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (this.down) return;
    cancelAnimationFrame(this.hoverRaf);
    this.hoverRaf = requestAnimationFrame(() => {
      const fdi = this.pick(e);
      this.stage.renderer.domElement.style.cursor = fdi ? 'pointer' : 'grab';
      if (fdi !== this.settings.hoveredFdi) this.cb.onHover(fdi);
    });
  };

  private onPointerLeave = (): void => {
    cancelAnimationFrame(this.hoverRaf);
    if (this.settings.hoveredFdi !== null) this.cb.onHover(null);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.down = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    const d = this.down;
    this.down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
    const fdi = this.pick(e);
    if (fdi) this.cb.onSelect(fdi);
  };
}
