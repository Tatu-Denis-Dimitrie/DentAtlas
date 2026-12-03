/**
 * Romanian count phrases: "1 dinte", "8 dinți", "32 de dinți" (numbers whose last two digits are 00 or ≥ 20 take
 * the preposition "de").
 */
export function roCount(n: number, singular: string, plural: string): string {
  if (n === 1) return `1 ${singular}`;
  const lastTwo = Math.abs(n) % 100;
  const de = n !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return `${n} ${de ? 'de ' : ''}${plural}`;
}

/** Only the noun part: roNoun(1, 'rădăcină', 'rădăcini') → "rădăcină"; roNoun(32, 'dinte', 'dinți') → "de dinți". */
export function roNoun(n: number, singular: string, plural: string): string {
  return roCount(n, singular, plural).replace(/^-?\d+\s/, '');
}
