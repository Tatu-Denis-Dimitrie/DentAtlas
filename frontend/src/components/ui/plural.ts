/** Count phrases: pluralize(1, 'tooth', 'teeth') → "1 tooth"; pluralize(32, 'tooth', 'teeth') → "32 teeth". */
export function pluralize(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}
