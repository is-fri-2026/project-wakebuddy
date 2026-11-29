import { daysToMask, maskToDays } from './weekdays';

describe('weekday bitmask', () => {
  it('maps Monday to 1 and Sunday to 64', () => {
    expect(daysToMask([1])).toBe(1);
    expect(daysToMask([7])).toBe(64);
  });

  it('round-trips every combination of days', () => {
    for (let mask = 1; mask <= 127; mask++) expect(daysToMask(maskToDays(mask))).toBe(mask);
  });

  it('weekdays Monday to Friday is mask 31', () => {
    expect(daysToMask([1, 2, 3, 4, 5])).toBe(31);
    expect(maskToDays(31)).toEqual([1, 2, 3, 4, 5]);
  });
});
