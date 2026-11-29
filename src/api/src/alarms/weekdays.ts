/** ISO weekdays: 1 = Monday ... 7 = Sunday. Stored as a bitmask, Monday = bit 0 (mask 1..127). */
export function daysToMask(days: number[]): number {
  return days.reduce((mask, d) => mask | (1 << (d - 1)), 0);
}

export function maskToDays(mask: number): number[] {
  const days: number[] = [];
  for (let d = 1; d <= 7; d++) if (mask & (1 << (d - 1))) days.push(d);
  return days;
}
