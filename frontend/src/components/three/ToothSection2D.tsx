/**
 * ToothSection2D — labelled anatomical cross-section illustration of one tooth, generated from the same SDF model
 * as the 3D viewer (docs/SPEC.md §6.5).
 *
 * CONTRACT (do not change the props without updating every caller):
 *  - Draws gingiva, alveolar bone, PDL, cementum, enamel, dentin, pulp, vessels (arteries red / veins blue) and nerves.
 *  - Respects store.layers visibility when `useStoreLayers` (default true); otherwise shows every layer.
 *  - Highlights `highlightLayer` if given, else store.activeLayer.
 *  - `interactive` (default true): hovering a region shows its layer name; clicking calls store.setActiveLayer(key).
 *  - Fills its parent width; keeps the aspect ratio of the section (portrait).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LayerKey, Tooth } from '../../types';
import { store, useAppStore } from '../../state/store';
import { sampleSection, SECTION_CLASSES, toShapeInput, type SectionClass, type SectionSample } from '../../three/geometry';
import { ARTERY_COLOR, LAYER_COLORS, LAYER_KEYS, LAYER_LABELS, VEIN_COLOR } from '../../three/palette';
import { CLASS_LAYER, composite, paintBase } from '../../three/sectionPainter';
import './three.css';

export interface ToothSection2DProps {
  tooth: Tooth;
  /** 'auto' (default) picks the most informative plane for the tooth (e.g. through both roots of a lower molar). */
  plane?: 'auto' | 'buccolingual' | 'mesiodistal';
  showLabels?: boolean;
  interactive?: boolean;
  highlightLayer?: LayerKey | null;
  useStoreLayers?: boolean;
  className?: string;
}

const W = 600;
const H = 800;
const ALL_VISIBLE = Object.fromEntries(LAYER_KEYS.map((k) => [k, true])) as Record<LayerKey, boolean>;

const CLASS_LABEL: Record<Exclude<SectionClass, 'background'>, string> = {
  gingiva: LAYER_LABELS.gingiva,
  bone: LAYER_LABELS.bone,
  pdl: LAYER_LABELS.pdl,
  cementum: LAYER_LABELS.cementum,
  enamel: LAYER_LABELS.enamel,
  dentin: LAYER_LABELS.dentin,
  pulp: LAYER_LABELS.pulp,
  artery: 'Artery',
  vein: 'Vein',
  nerve: 'Nerve',
};
const CLASS_DOT: Record<Exclude<SectionClass, 'background'>, string> = {
  ...LAYER_COLORS,
  artery: ARTERY_COLOR,
  vein: VEIN_COLOR,
  nerve: LAYER_COLORS.nerves,
} as Record<Exclude<SectionClass, 'background'>, string>;

/** Section samples are cached per (shape, plane): mirror teeth and re-mounts reuse them. */
const sampleCache = new Map<string, Promise<SectionSample>>();
function getSample(tooth: Tooth, plane: 'auto' | 'buccolingual' | 'mesiodistal'): Promise<SectionSample> {
  const input = toShapeInput(tooth);
  const key = `${input.key}|${plane}`;
  let p = sampleCache.get(key);
  if (!p) {
    p = sampleSection(input, { plane, width: W, height: H, includeSupport: true });
    p.catch(() => sampleCache.delete(key));
    sampleCache.set(key, p);
  }
  return p;
}

interface LabelBox {
  cls: Exclude<SectionClass, 'background'>;
  layer: LayerKey;
  side: 'left' | 'right';
  ax: number;
  ay: number;
  ly: number;
}

/** Places labels in two columns (left / right of the drawing), sorted by anchor height, without overlaps. */
function layoutLabels(sample: SectionSample, visible: Record<LayerKey, boolean>): LabelBox[] {
  const boxes: LabelBox[] = [];
  for (const cls of SECTION_CLASSES) {
    if (cls === 'background') continue;
    const a = sample.anchors[cls];
    const layer = CLASS_LAYER[cls];
    if (!a || !visible[layer]) continue;
    boxes.push({ cls, layer, side: a[0] < W / 2 ? 'left' : 'right', ax: a[0], ay: a[1], ly: a[1] });
  }
  const gap = 44;
  for (const side of ['left', 'right'] as const) {
    const col = boxes.filter((b) => b.side === side).sort((a, b) => a.ay - b.ay);
    for (let i = 0; i < col.length; i++) {
      col[i].ly = Math.max(col[i].ay, i > 0 ? col[i - 1].ly + gap : 30);
    }
    // Pull back up if the column overflows the bottom.
    for (let i = col.length - 1; i >= 0; i--) {
      const max = i < col.length - 1 ? col[i + 1].ly - gap : H - 24;
      col[i].ly = Math.min(col[i].ly, max);
    }
  }
  return boxes;
}

export default function ToothSection2D({
  tooth,
  plane = 'auto',
  showLabels = true,
  interactive = true,
  highlightLayer,
  useStoreLayers = true,
  className,
}: ToothSection2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sample, setSample] = useState<SectionSample | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState<{ cls: Exclude<SectionClass, 'background'>; x: number; y: number } | null>(null);
  const storeLayers = useAppStore((s) => s.layers);
  const activeLayer = useAppStore((s) => s.activeLayer);
  const visible = useStoreLayers ? storeLayers : ALL_VISIBLE;
  const highlight = highlightLayer !== undefined ? highlightLayer : activeLayer;

  useEffect(() => {
    let alive = true;
    setError(false);
    getSample(tooth, plane).then(
      (s) => alive && setSample(s),
      (e) => {
        console.error('[ToothSection2D]', e);
        if (alive) setError(true);
      },
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tooth.dentition, tooth.jaw, tooth.kind, plane, attempt]);

  const base = useMemo(() => (sample ? paintBase(sample) : null), [sample]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sample || !base) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(sample.width, sample.height);
    composite(sample, base, img.data, visible, highlight);
    ctx.putImageData(img, 0, 0);
  }, [sample, base, visible, highlight]);

  const labels = useMemo(() => (sample && showLabels ? layoutLabels(sample, visible) : []), [sample, showLabels, visible]);

  const classAt = (e: { clientX: number; clientY: number }) => {
    const canvas = canvasRef.current;
    if (!canvas || !sample) return null;
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * sample.width);
    const y = Math.floor(((e.clientY - r.top) / r.height) * sample.height);
    if (x < 0 || y < 0 || x >= sample.width || y >= sample.height) return null;
    const cls = SECTION_CLASSES[sample.labels[x + y * sample.width]];
    if (cls === 'background' || !visible[CLASS_LAYER[cls]]) return null;
    return { cls, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  const planeName = sample?.plane === 'mesiodistal' ? 'Mesiodistal' : 'Buccolingual';

  return (
    <figure
      className={['sec2d', interactive ? 'sec2d--interactive' : '', className].filter(Boolean).join(' ')}
      style={{ aspectRatio: `${W} / ${H}` }}
      aria-label={`${planeName} section through the ${tooth.name.toLowerCase()}`}
      onPointerMove={interactive ? (e) => setHover(classAt(e)) : undefined}
      onPointerLeave={interactive ? () => setHover(null) : undefined}
      onClick={
        interactive
          ? (e) => {
              const h = classAt(e);
              if (h) store.setActiveLayer(CLASS_LAYER[h.cls]);
            }
          : undefined
      }
    >
      <canvas ref={canvasRef} width={W} height={H} className="sec2d__canvas" aria-hidden="true" />
      {!sample && !error && <div className="sec2d__loading skeleton" aria-hidden="true" />}
      {error && (
        <div className="tv3d__error" role="alert">
          <p>The section could not be generated.</p>
          <button type="button" className="btn btn-sm" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      )}
      {sample && (
        <>
          <span className="sec2d__axis sec2d__axis--left">{sample.axisLabels.left}</span>
          <span className="sec2d__axis sec2d__axis--right">{sample.axisLabels.right}</span>
        </>
      )}
      {labels.length > 0 && (
        <>
          <svg className="sec2d__leaders" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            {labels.map((l) => {
              const lx = l.side === 'left' ? 92 : W - 92;
              const dim = highlight !== null && highlight !== l.layer;
              return (
                <g key={l.cls} className={dim ? 'is-dim' : undefined}>
                  <polyline points={`${lx},${l.ly} ${l.side === 'left' ? lx + 24 : lx - 24},${l.ly} ${l.ax},${l.ay}`} />
                  <circle cx={l.ax} cy={l.ay} r={4.5} style={{ fill: CLASS_DOT[l.cls] }} />
                </g>
              );
            })}
          </svg>
          {labels.map((l) => (
            <span
              key={l.cls}
              className={[
                'sec2d__label',
                `sec2d__label--${l.side}`,
                highlight === l.layer ? 'is-active' : '',
                highlight !== null && highlight !== l.layer ? 'is-dim' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ top: `${(l.ly / H) * 100}%`, ['--c' as string]: CLASS_DOT[l.cls] }}
            >
              {CLASS_LABEL[l.cls]}
            </span>
          ))}
        </>
      )}
      {hover && (
        <span className="sec2d__tip" style={{ left: `${hover.x}%`, top: `${hover.y}%`, ['--c' as string]: CLASS_DOT[hover.cls] }}>
          {CLASS_LABEL[hover.cls]}
        </span>
      )}
    </figure>
  );
}
