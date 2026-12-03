import type { CSSProperties } from 'react';
import { cx } from '../ui/cx';

interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  d: number;
}

/** Placeholder teeth laid out on two elliptical arches (front teeth at the centre, molars at the ends). */
function archSlots(): Slot[] {
  const out: Slot[] = [];
  const widths = [11, 9, 10, 10, 10, 14, 13, 12];
  for (const jaw of [-1, 1] as const) {
    for (const side of [-1, 1] as const) {
      widths.forEach((w, i) => {
        const t = (i + 0.5) / 8; // 0 = midline … 1 = back of the arch
        const angle = t * 1.32;
        const x = 200 + side * Math.sin(angle) * 150;
        const cy = jaw < 0 ? 52 : 208;
        const y = cy - jaw * (1 - Math.cos(angle)) * 118;
        const rot = side * jaw * (angle * 180) / Math.PI;
        out.push({ x, y, w, h: 12 + (i < 3 ? 4 : 0), r: -rot, d: i * 90 });
      });
    }
  }
  return out;
}

const SLOTS = archSlots();

export interface StageSkeletonProps {
  label?: string;
  variant?: 'arch' | 'chart';
  className?: string;
}

/** Loading placeholder for the explorer stage: pulsing arches (3D) or chart rows (odontogram). */
export default function StageSkeleton({ label = 'Loading the dentition…', variant = 'arch', className }: StageSkeletonProps) {
  return (
    <div className={cx('xskel', className)} role="status" aria-live="polite">
      {variant === 'arch' ? (
        <svg className="xskel__art" viewBox="0 0 400 260" aria-hidden="true">
          {SLOTS.map((s, i) => (
            <rect
              key={i}
              className="xskel__tooth"
              x={s.x - s.w / 2}
              y={s.y - s.h / 2}
              width={s.w}
              height={s.h}
              rx={4}
              transform={`rotate(${s.r} ${s.x} ${s.y})`}
              style={{ '--d': `${s.d}ms` } as CSSProperties}
            />
          ))}
        </svg>
      ) : (
        <svg className="xskel__art xskel__art--chart" viewBox="0 0 400 150" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => {
            const row = i < 16 ? 0 : 1;
            const k = i % 16;
            const fromMid = k < 8 ? 7 - k : k - 8;
            const x = 22 + k * 22.6 + (k >= 8 ? 6 : 0);
            const h = 44 - fromMid * 1.5;
            return (
              <rect
                key={i}
                className="xskel__tooth"
                x={x}
                y={row === 0 ? 70 - h : 80}
                width={17}
                height={h}
                rx={6}
                style={{ '--d': `${fromMid * 90}ms` } as CSSProperties}
              />
            );
          })}
        </svg>
      )}
      <p className="xskel__label">{label}</p>
    </div>
  );
}
