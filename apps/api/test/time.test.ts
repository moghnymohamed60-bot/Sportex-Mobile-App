import { zonedToUtc } from '@sportex/shared';
import { expect, it } from 'vitest';

it('uses winter and summer time in Cairo', () => {
  expect(zonedToUtc('2026-12-05', '10:00').toISOString()).toBe('2026-12-05T08:00:00.000Z');
  expect(zonedToUtc('2026-07-05', '10:00').toISOString()).toBe('2026-07-05T07:00:00.000Z');
});

it('rejects an invalid day', () => {
  expect(() => zonedToUtc('2026-13-05', '10:00')).toThrow(RangeError);
});
