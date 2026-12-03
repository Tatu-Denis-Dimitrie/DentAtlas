/**
 * Helpers that turn engine output into three.js objects, plus the layer materials of the detail viewer.
 */
import * as THREE from 'three';
import type { MeshData, Polyline, SolidLayerKey } from './geometry';
import { ARTERY_COLOR, LAYER_COLORS, VEIN_COLOR } from './palette';

/** BufferGeometry over the engine's buffers (no copy; the buffers must not be modified afterwards). */
export function geometryOf(m: MeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  g.setIndex(new THREE.BufferAttribute(m.indices, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** A smooth tube along a polyline. */
export function tubeOf(line: Polyline, radialSegments = 8): THREE.BufferGeometry | null {
  const pts: THREE.Vector3[] = [];
  const p = line.points;
  for (let i = 0; i < p.length; i += 3) pts.push(new THREE.Vector3(p[i], p[i + 1], p[i + 2]));
  if (pts.length < 2) return null;
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const segments = Math.min(180, Math.max(8, Math.round(pts.length * 1.2)));
  return new THREE.TubeGeometry(curve, segments, line.radius, line.radius < 0.12 ? Math.min(6, radialSegments) : radialSegments, false);
}

/** Merges several geometries with the same attributes (position, normal, index) into one. */
export function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let nv = 0;
  let ni = 0;
  for (const g of geos) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const idx = new Uint32Array(ni);
  let vo = 0;
  let io = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array as Float32Array, vo * 3);
    nor.set(g.attributes.normal.array as Float32Array, vo * 3);
    const n = g.attributes.position.count;
    if (g.index) {
      const src = g.index.array;
      for (let i = 0; i < src.length; i++) idx[io + i] = src[i] + vo;
      io += src.length;
    } else {
      for (let i = 0; i < n; i++) idx[io + i] = vo + i;
      io += n;
    }
    vo += n;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

/**
 * Look of each solid layer (opaque mode). Glossy tissues (enamel, gingiva) use a physical material with clearcoat;
 * the matte ones a standard material — fewer and lighter shader programs.
 */
export function solidMaterial(key: SolidLayerKey): THREE.MeshStandardMaterial {
  const color = new THREE.Color(LAYER_COLORS[key]);
  switch (key) {
    case 'enamel':
      return new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.45, clearcoatRoughness: 0.35 });
    case 'gingiva':
      return new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    case 'dentin':
      return new THREE.MeshStandardMaterial({ color, roughness: 0.62 });
    case 'cementum':
      return new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
    case 'pulp':
      return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.42,
        emissive: color.clone().multiplyScalar(0.18),
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
    case 'pdl':
      return new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color.clone().multiplyScalar(0.06) });
    case 'bone':
      return new THREE.MeshStandardMaterial({ color: new THREE.Color('#b9a98c'), roughness: 0.95 });
  }
}

/** Emissive tube materials for nerves (yellow), arteries (red) and veins (blue). */
export function bundleMaterial(kind: 'nerve' | 'artery' | 'vein'): THREE.MeshStandardMaterial {
  const hex = kind === 'nerve' ? LAYER_COLORS.nerves : kind === 'artery' ? ARTERY_COLOR : VEIN_COLOR;
  const c = new THREE.Color(hex);
  return new THREE.MeshStandardMaterial({
    color: c,
    roughness: 0.38,
    emissive: c.clone(),
    emissiveIntensity: kind === 'nerve' ? 0.55 : 0.28,
  });
}

/**
 * X-ray look: a fresnel rim glow that is transparent face-on and bright at grazing angles (additive),
 * so the inner structures show through.
 */
export function xrayMaterial(hex: string, strength = 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uStrength: { value: strength },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      #include <clipping_planes_pars_vertex>
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uOpacity;
      varying vec3 vN;
      varying vec3 vV;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float rim = pow(f, 2.2);
        vec3 col = uColor * (0.06 + 1.25 * rim) * uStrength;
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    // Pure additive light: colour is added, the canvas alpha is left untouched (the page shows through).
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    side: THREE.DoubleSide,
    clipping: true,
  });
}
