/**
 * The 26 tooth shapes with the same average dimensions as the backend catalog — for tests and the dev pages only
 * (the app builds its inputs from the API with `toShapeInput`). Not imported by production code.
 */
import type { Dentition, Jaw, ToothKind, ToothType } from '../../types';
import type { ToothShapeInput } from './types';

type Row = [kind: ToothKind, type: ToothType, dims: [number, number, number, number, number, number], roots: number, cusps: number];

const PERMANENT_UPPER: Row[] = [
  ['central-incisor', 'incisor', [10.5, 13, 8.5, 7, 7, 6], 1, 0],
  ['lateral-incisor', 'incisor', [9, 13, 6.5, 5, 6, 5], 1, 0],
  ['canine', 'canine', [10, 17, 7.5, 5.5, 8, 7], 1, 1],
  ['first-premolar', 'premolar', [8.5, 14, 7, 5, 9, 8], 2, 2],
  ['second-premolar', 'premolar', [8.5, 14, 7, 5, 9, 8], 1, 2],
  ['first-molar', 'molar', [7.5, 13, 10, 8, 11, 10], 3, 4],
  ['second-molar', 'molar', [7, 12, 9, 7, 11, 10], 3, 4],
  ['third-molar', 'molar', [6.5, 11, 8.5, 6.5, 10, 9.5], 3, 3],
];
const PERMANENT_LOWER: Row[] = [
  ['central-incisor', 'incisor', [9, 12.5, 5, 3.5, 6, 5.3], 1, 0],
  ['lateral-incisor', 'incisor', [9.5, 14, 5.5, 4, 6.5, 5.8], 1, 0],
  ['canine', 'canine', [11, 16, 7, 5.5, 7.5, 7], 1, 1],
  ['first-premolar', 'premolar', [8.5, 14, 7, 5, 7.5, 6.5], 1, 2],
  ['second-premolar', 'premolar', [8, 14.5, 7, 5, 8, 7], 1, 3],
  ['first-molar', 'molar', [7.5, 14, 11, 9, 10.5, 9], 2, 5],
  ['second-molar', 'molar', [7, 13, 10.5, 8, 10, 9], 2, 4],
  ['third-molar', 'molar', [7, 11, 10, 7.5, 9.5, 9], 2, 4],
];
const PRIMARY_UPPER: Row[] = [
  ['central-incisor', 'incisor', [6, 10, 6.5, 4.5, 5, 4], 1, 0],
  ['lateral-incisor', 'incisor', [5.6, 11.4, 5.1, 3.7, 4, 3.7], 1, 0],
  ['canine', 'canine', [6.5, 13.5, 7, 5.1, 7, 5.5], 1, 1],
  ['first-molar', 'molar', [5.1, 10, 7.3, 5.2, 8.5, 6.9], 3, 3],
  ['second-molar', 'molar', [5.7, 11.7, 8.2, 6.4, 10, 8.3], 3, 4],
];
const PRIMARY_LOWER: Row[] = [
  ['central-incisor', 'incisor', [5, 9, 4.2, 3, 4, 3.5], 1, 0],
  ['lateral-incisor', 'incisor', [5.2, 10, 4.1, 3, 4, 3.5], 1, 0],
  ['canine', 'canine', [6, 11.5, 5, 3.7, 4.8, 4], 1, 1],
  ['first-molar', 'molar', [6, 9.8, 7.7, 6.5, 7, 5.3], 2, 4],
  ['second-molar', 'molar', [5.5, 11.3, 9.9, 7.2, 8.7, 6.4], 2, 5],
];

function make(dentition: Dentition, jaw: Jaw, rows: Row[]): ToothShapeInput[] {
  return rows.map(([kind, type, d, rootCount, cuspCount]) => ({
    key: `${dentition}-${jaw}-${kind}`,
    dentition,
    jaw,
    type,
    kind,
    dimensions: {
      crownHeight: d[0],
      rootLength: d[1],
      totalLength: d[0] + d[1],
      mesiodistal: d[2],
      mesiodistalCervical: d[3],
      buccolingual: d[4],
      buccolingualCervical: d[5],
    },
    rootCount,
    cuspCount,
  }));
}

/** Rows in display order: permanent upper, permanent lower, primary upper, primary lower. */
export const SHAPE_ROWS: readonly { title: string; shapes: ToothShapeInput[] }[] = [
  { title: 'Permanenți — maxilar', shapes: make('permanent', 'upper', PERMANENT_UPPER) },
  { title: 'Permanenți — mandibulă', shapes: make('permanent', 'lower', PERMANENT_LOWER) },
  { title: 'Temporari — maxilar', shapes: make('primary', 'upper', PRIMARY_UPPER) },
  { title: 'Temporari — mandibulă', shapes: make('primary', 'lower', PRIMARY_LOWER) },
];

export const ALL_SHAPES: readonly ToothShapeInput[] = SHAPE_ROWS.flatMap((r) => r.shapes);

export function shapeByKey(key: string): ToothShapeInput | undefined {
  return ALL_SHAPES.find((s) => s.key === key);
}
