import { useId, type CSSProperties } from 'react';
import { cx } from '../ui/cx';
import { getToothGlyph, type GlyphTooth } from './glyphGeometry';
import './ToothGlyph.css';

export interface ToothGlyphProps {
  tooth: GlyphTooth;
  /** Mirror horizontally (mesial side facing left — teeth on the patient's left in a chart). */
  flipX?: boolean;
  /** Crown pointing down (upper teeth in a dental chart). */
  flipY?: boolean;
  /** Padding around the drawing, in mm. */
  pad?: number;
  /** Accessible title; without it the drawing is decorative (aria-hidden). */
  title?: string;
  className?: string;
  style?: CSSProperties;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Stylized anatomical tooth (facial view) drawn from the tooth's real dimensions: enamel crown, dentin core,
 * roots, pulp chamber, canals and nerve fibres. Exposes its intrinsic size in millimetres through the CSS custom
 * properties `--gw` / `--gh` so a parent can size it as `calc(var(--gw) * <px per mm>)`.
 */
export default function ToothGlyph({ tooth, flipX = false, flipY = false, pad = 0.6, title, className, style }: ToothGlyphProps) {
  const s = getToothGlyph(tooth);
  const uid = `tg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { minX, maxX, minY, maxY } = s.bounds;
  const x0 = (flipX ? -maxX : minX) - pad;
  const y0 = (flipY ? -maxY : minY) - pad;
  const vw = maxX - minX + 2 * pad;
  const vh = maxY - minY + 2 * pad;
  const transform = flipX || flipY ? `scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})` : undefined;

  return (
    <svg
      className={cx('tglyph', tooth.dentition === 'primary' && 'tglyph--primary', className)}
      viewBox={`${r2(x0)} ${r2(y0)} ${r2(vw)} ${r2(vh)}`}
      style={{ '--gw': r2(vw), '--gh': r2(vh), ...style } as CSSProperties}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      overflow="visible"
    >
      <defs>
        <linearGradient id={`${uid}-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="tglyph__stop--crown-a" />
          <stop offset="1" className="tglyph__stop--crown-b" />
        </linearGradient>
        <linearGradient id={`${uid}-r`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="tglyph__stop--root-a" />
          <stop offset="1" className="tglyph__stop--root-b" />
        </linearGradient>
        <clipPath id={`${uid}-k`}>
          <path d={s.crown} />
        </clipPath>
      </defs>
      <g transform={transform}>
        {s.rootsBack && <path className="tglyph__root tglyph__root--back" d={s.rootsBack} fill={`url(#${uid}-r)`} />}
        <path className="tglyph__root" d={s.roots} fill={`url(#${uid}-r)`} />
        {s.crownBack && <path className="tglyph__crown-back" d={s.crownBack} />}
        <path className="tglyph__crown" d={s.crown} fill={`url(#${uid}-c)`} />
        <g clipPath={`url(#${uid}-k)`}>
          <path className="tglyph__dentin" d={s.crown} transform={`scale(${s.dentinScale.sx} ${s.dentinScale.sy})`} />
        </g>
        <g className="tglyph__pulp">
          <path className="tglyph__chamber" d={s.chamber} />
          <path className="tglyph__canals" d={s.canals} />
        </g>
        <path className="tglyph__nerves" d={s.nerves} />
        <path className="tglyph__cej" d={s.cej} />
      </g>
    </svg>
  );
}
