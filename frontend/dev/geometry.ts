/**
 * Visual test page of the geometry engine (dev only, not part of the production build).
 *   /dev/geometry.html?view=grid
 *   /dev/geometry.html?view=layered&key=permanent-lower-first-molar&cut=buccolingual|mesiodistal|none&offset=0&support=1&yaw=0
 *   /dev/geometry.html?view=section&key=permanent-upper-first-molar&plane=auto
 * Sets window.__ready = true when the scene is complete.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cutPlaneFor, meshLayeredTooth, meshToothSurface, sampleSection, SECTION_CLASSES, type MeshData } from '../src/three/geometry';
import { SHAPE_ROWS, shapeByKey } from '../src/three/geometry/testShapes';
import { ARTERY_COLOR, LAYER_COLORS, VEIN_COLOR } from '../src/three/palette';

const q = new URLSearchParams(location.search);
const view = q.get('view') ?? 'grid';
const host = document.getElementById('c')!;
const labelsEl = document.getElementById('labels')!;
(window as unknown as { __ready: boolean }).__ready = false;

function geometryOf(m: MeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  return g;
}

function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070b14');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(3, 5, 6);
  scene.add(key, new THREE.AmbientLight('#8899bb', 0.25));
  return { renderer, scene };
}

async function grid() {
  const { renderer, scene } = makeRenderer();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -500, 500);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#f1ebdd', roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const rowH = 34;
  let maxW = 0;
  const jobs: Promise<void>[] = [];
  SHAPE_ROWS.forEach((row, ri) => {
    let x = 0;
    const y = -ri * rowH;
    row.shapes.forEach((s) => {
      const w = s.dimensions.mesiodistal + 4;
      const cx = x + w / 2;
      x += w;
      jobs.push(
        meshToothSurface(s).then((res) => {
          const mesh = new THREE.Mesh(geometryOf(res.mesh), mat);
          const upper = s.jaw === 'upper';
          // Buccal (+Z) faces the camera; upper teeth crown-down like in the mouth.
          mesh.rotation.z = upper ? Math.PI : 0;
          mesh.position.set(cx, y + (upper ? 4 : -4), 0);
          scene.add(mesh);
          const span = document.createElement('span');
          span.textContent = s.kind;
          span.dataset.x = String(cx);
          span.dataset.y = String(y - 16);
          labelsEl.appendChild(span);
        }),
      );
    });
    maxW = Math.max(maxW, x);
  });
  await Promise.all(jobs);
  const W = maxW + 6;
  const Ht = rowH * SHAPE_ROWS.length + 6;
  const aspect = innerWidth / innerHeight;
  const halfH = Math.max(Ht / 2, W / 2 / aspect);
  camera.left = -halfH * aspect;
  camera.right = halfH * aspect;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.position.set(maxW / 2, -rowH * 1.5, 100);
  camera.lookAt(maxW / 2, -rowH * 1.5, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  for (const span of labelsEl.querySelectorAll('span')) {
    const v = new THREE.Vector3(Number((span as HTMLElement).dataset.x), Number((span as HTMLElement).dataset.y), 0).project(camera);
    (span as HTMLElement).style.left = `${((v.x + 1) / 2) * innerWidth}px`;
    (span as HTMLElement).style.top = `${((1 - v.y) / 2) * innerHeight}px`;
  }
}

async function layered() {
  const s = shapeByKey(q.get('key') ?? 'permanent-lower-first-molar')!;
  const cutMode = (q.get('cut') ?? 'buccolingual') as 'buccolingual' | 'mesiodistal' | 'none';
  const offset = Number(q.get('offset') ?? 0);
  const support = q.get('support') !== '0';
  const { renderer, scene } = makeRenderer();
  renderer.localClippingEnabled = true;
  const cut = cutMode === 'none' ? null : cutPlaneFor(cutMode, offset, s);
  const res = await meshLayeredTooth(s, { cut, includeSupport: support });
  const clip = cut ? [new THREE.Plane(new THREE.Vector3(-cut.normal[0], -cut.normal[1], -cut.normal[2]), cut.offset)] : [];
  const group = new THREE.Group();
  for (const [k, m] of Object.entries(res.solids)) {
    if (!m) continue;
    const color = LAYER_COLORS[k as keyof typeof LAYER_COLORS];
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: k === 'enamel' ? 0.25 : k === 'bone' ? 0.85 : 0.55,
      clearcoat: k === 'enamel' ? 0.7 : 0,
      side: THREE.FrontSide,
    });
    group.add(new THREE.Mesh(geometryOf(m), mat));
  }
  const tubes = (lines: { points: Float32Array; radius: number }[], color: string, emissive = false) => {
    for (const l of lines) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < l.points.length; i += 3) pts.push(new THREE.Vector3(l.points[i], l.points[i + 1], l.points[i + 2]));
      if (pts.length < 2) continue;
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), l.radius, 8, false);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: emissive ? color : '#000000', emissiveIntensity: 0.5, clippingPlanes: clip });
      group.add(new THREE.Mesh(geo, mat));
    }
  };
  tubes(res.nerves, LAYER_COLORS.nerves, true);
  tubes(res.arteries, ARTERY_COLOR);
  tubes(res.veins, VEIN_COLOR);
  scene.add(group);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 500);
  const c = new THREE.Vector3(0, (res.crownTipY + res.apexY) / 2 - 1, 0);
  const dist = (res.crownTipY - res.apexY) * 2.6;
  const yaw = (Number(q.get('yaw') ?? (cutMode === 'mesiodistal' ? 0 : 90)) * Math.PI) / 180;
  camera.position.set(c.x + Math.sin(yaw) * dist, c.y + dist * 0.12, c.z + Math.cos(yaw) * dist);
  camera.lookAt(c);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(c);
  const loop = () => {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();
}

async function section() {
  const s = shapeByKey(q.get('key') ?? 'permanent-upper-first-molar')!;
  const W = 600;
  const H = 800;
  const res = await sampleSection(s, { width: W, height: H, plane: (q.get('plane') ?? 'auto') as 'auto' });
  const canvas = document.createElement('canvas');
  canvas.className = 'section';
  canvas.width = W;
  canvas.height = H;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const colors: Record<string, string> = {
    background: '#0b1020',
    gingiva: LAYER_COLORS.gingiva,
    bone: LAYER_COLORS.bone,
    pdl: LAYER_COLORS.pdl,
    cementum: LAYER_COLORS.cementum,
    enamel: LAYER_COLORS.enamel,
    dentin: LAYER_COLORS.dentin,
    pulp: LAYER_COLORS.pulp,
    artery: ARTERY_COLOR,
    vein: VEIN_COLOR,
    nerve: LAYER_COLORS.nerves,
  };
  const rgb = SECTION_CLASSES.map((c) => new THREE.Color(colors[c]));
  for (let i = 0; i < res.labels.length; i++) {
    const c = rgb[res.labels[i]];
    const shade = res.labels[i] === 0 ? 1 : 0.82 + 0.18 * Math.min(1, res.depth[i] / 0.6);
    img.data[i * 4] = c.r * 255 * shade;
    img.data[i * 4 + 1] = c.g * 255 * shade;
    img.data[i * 4 + 2] = c.b * 255 * shade;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui';
  ctx.fillText(res.axisLabels.left, 10, H / 2);
  ctx.fillText(res.axisLabels.right, W - 80, H / 2);
  for (const [k, a] of Object.entries(res.anchors)) {
    ctx.fillStyle = '#000';
    ctx.fillText(k, a![0] - 15, a![1]);
  }
}

const run = view === 'layered' ? layered : view === 'section' ? section : grid;
run().then(
  () => setTimeout(() => ((window as unknown as { __ready: boolean }).__ready = true), 300),
  (e) => {
    document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;top:0;color:#f88">${String(e?.stack ?? e)}</pre>`);
  },
);
