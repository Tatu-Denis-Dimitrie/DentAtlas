import type { Tooth, ToothType } from '../../types';

export type TypeCounts = Record<ToothType, number>;

export function countByType(teeth: readonly Tooth[] | undefined): TypeCounts {
  const counts: TypeCounts = { incisor: 0, canine: 0, premolar: 0, molar: 0 };
  for (const t of teeth ?? []) counts[t.type]++;
  return counts;
}

/** In a chart / facing view, teeth on the patient's left have their mesial side towards the viewer's left. */
export function mesialFacesLeft(t: Pick<Tooth, 'side'>): boolean {
  return t.side === 'left';
}
