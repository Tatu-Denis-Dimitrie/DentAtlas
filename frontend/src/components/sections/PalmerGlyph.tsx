/**
 * Renders a Palmer (Zsigmondy) notation such as "6┘", "└6", "6┐", "┌6" (or "D┘" for primary teeth) as a number
 * framed by the two quadrant lines, drawn with CSS borders (crisper than box-drawing glyphs, font independent).
 */
import { cx } from './sectionHooks';
import './PalmerGlyph.css';

/** Corner symbol → which sides of the number carry the quadrant lines, and the quadrant name. */
const CORNERS = {
  '┘': { cls: 'pg--ur', name: 'cadranul superior drept' },
  '└': { cls: 'pg--ul', name: 'cadranul superior stâng' },
  '┐': { cls: 'pg--lr', name: 'cadranul inferior drept' },
  '┌': { cls: 'pg--ll', name: 'cadranul inferior stâng' },
} as const;

type Corner = keyof typeof CORNERS;

function parsePalmer(palmer: string): { value: string; corner: Corner | null } {
  const corner = (Object.keys(CORNERS) as Corner[]).find((c) => palmer.includes(c)) ?? null;
  const value = palmer.replace(/[┘└┐┌]/g, '').trim();
  return { value, corner };
}

export interface PalmerGlyphProps {
  palmer: string;
  className?: string;
}

export default function PalmerGlyph({ palmer, className }: PalmerGlyphProps) {
  const { value, corner } = parsePalmer(palmer);
  if (!corner) return <span className={className}>{palmer}</span>;
  return (
    <span className={cx('pg', CORNERS[corner].cls, className)}>
      <span className="pg__value" aria-hidden="true">
        {value}
      </span>
      <span className="visually-hidden">
        {value}, {CORNERS[corner].name}
      </span>
    </span>
  );
}
