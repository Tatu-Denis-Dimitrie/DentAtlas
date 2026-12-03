/**
 * Pure helpers about teeth: labels, numbering, chart ordering, navigation. docs/SPEC.md §5.4.
 */
import type { Jaw, NumberingSystem, Side, Tooth, ToothType } from '../types';

export const TYPE_LABELS: Record<ToothType, { singular: string; plural: string }> = {
  incisor: { singular: 'Incisiv', plural: 'Incisivi' },
  canine: { singular: 'Canin', plural: 'Canini' },
  premolar: { singular: 'Premolar', plural: 'Premolari' },
  molar: { singular: 'Molar', plural: 'Molari' },
};

export const TYPE_ORDER: readonly ToothType[] = ['incisor', 'canine', 'premolar', 'molar'];

export const JAW_LABELS: Record<Jaw, { short: string; long: string }> = {
  upper: { short: 'Superior', long: 'Maxilar (arcada superioară)' },
  lower: { short: 'Inferior', long: 'Mandibulă (arcada inferioară)' },
};

export const SIDE_LABELS: Record<Side, string> = { right: 'dreapta', left: 'stânga' };

export const NUMBERING_LABELS: Record<NumberingSystem, { name: string; short: string }> = {
  fdi: { name: 'FDI (ISO 3950)', short: 'FDI' },
  universal: { name: 'Universal (ADA)', short: 'Universal' },
  palmer: { name: 'Palmer (Zsigmondy)', short: 'Palmer' },
};

/** The tooth's number in the given numbering system. */
export function toothNumber(tooth: Tooth, system: NumberingSystem): string {
  switch (system) {
    case 'fdi':
      return String(tooth.fdi);
    case 'universal':
      return tooth.universal;
    case 'palmer':
      return tooth.palmer;
  }
}

export function isPrimaryFdi(fdi: number): boolean {
  return Math.floor(fdi / 10) >= 5;
}

/**
 * Dental-chart ordering as seen by a dentist facing the patient: the patient's RIGHT side appears on the LEFT.
 * upper: Q1 (8→1) then Q2 (1→8)  — e.g. 18 … 11 | 21 … 28
 * lower: Q4 (8→1) then Q3 (1→8)  — e.g. 48 … 41 | 31 … 38
 * (Primary: quadrants 5/6 upper, 8/7 lower.)
 */
export function chartRows(teeth: readonly Tooth[]): { upper: Tooth[]; lower: Tooth[] } {
  const q = (n: number) => teeth.filter((t) => t.quadrant % 4 === n % 4);
  const desc = (a: Tooth, b: Tooth) => b.position - a.position;
  const asc = (a: Tooth, b: Tooth) => a.position - b.position;
  // quadrant % 4: 1→1, 2→2, 3→3, 4→0, 5→1, 6→2, 7→3, 8→0
  return {
    upper: [...q(1).sort(desc), ...q(2).sort(asc)],
    lower: [...q(4).sort(desc), ...q(3).sort(asc)],
  };
}

/** Chart order flattened: upper row left→right, then lower row left→right. */
export function chartOrder(teeth: readonly Tooth[]): Tooth[] {
  const { upper, lower } = chartRows(teeth);
  return [...upper, ...lower];
}

/** Previous/next tooth in chart order (wraps around). */
export function adjacentTooth(teeth: readonly Tooth[], fdi: number, dir: 1 | -1): Tooth | undefined {
  const order = chartOrder(teeth);
  const i = order.findIndex((t) => t.fdi === fdi);
  if (i < 0 || order.length === 0) return undefined;
  return order[(i + dir + order.length) % order.length];
}

/** e.g. "Maxilar · dreapta" */
export function locationLabel(tooth: Tooth): string {
  return `${tooth.jaw === 'upper' ? 'Maxilar' : 'Mandibulă'} · ${SIDE_LABELS[tooth.side]}`;
}

/** Formats a number of millimetres in Romanian style: 10.5 → "10,5 mm". */
export function mm(value: number): string {
  return `${value.toLocaleString('ro-RO', { maximumFractionDigits: 1 })} mm`;
}
