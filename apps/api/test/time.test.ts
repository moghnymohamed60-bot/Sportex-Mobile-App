import { nextPeriod, outsideAgeGroup, periodEnd, weekStart, zonedToUtc } from '@sportex/shared';
import { expect, it } from 'vitest';

it('uses winter and summer time in Cairo', () => {
  expect(zonedToUtc('2026-12-05', '10:00').toISOString()).toBe('2026-12-05T08:00:00.000Z');
  expect(zonedToUtc('2026-07-05', '10:00').toISOString()).toBe('2026-07-05T07:00:00.000Z');
});

it('rejects an invalid day', () => {
  expect(() => zonedToUtc('2026-13-05', '10:00')).toThrow(RangeError);
});

it('starts the club week on Saturday', () => {
  expect(weekStart('2026-12-05')).toBe('2026-12-05');
  expect(weekStart('2026-12-11')).toBe('2026-12-05');
  expect(weekStart('2026-12-12')).toBe('2026-12-12');
  expect(weekStart('2027-01-01')).toBe('2026-12-26');
});

it('ends a membership the day before the same date', () => {
  expect(periodEnd('2026-12-01', 12)).toBe('2027-11-30');
  expect(periodEnd('2027-01-31', 1)).toBe('2027-02-27');
  expect(periodEnd('2028-02-29', 12)).toBe('2029-02-27');
  expect(periodEnd('2026-08-31', 6)).toBe('2027-02-27');
});

it('starts a new membership after the paid one, or today after a gap', () => {
  const [startsOn, endsOn] = ['2027-12-01', '2028-11-30'];
  expect(nextPeriod('2026-12-05', '2027-11-30', 12)).toEqual({ startsOn, endsOn });
  expect(nextPeriod('2026-12-05', '2026-12-05', 12).startsOn).toBe('2026-12-06');
  expect(nextPeriod('2026-12-05', '2026-12-04', 12).startsOn).toBe('2026-12-05');
  expect(nextPeriod('2026-12-05', null, 6).endsOn).toBe('2027-06-04');
});

it('counts age groups by birth year', () => {
  const team = { bornFrom: 2014, bornTo: 2015 };
  expect(outsideAgeGroup(team, '2014-01-01')).toBe(false);
  expect(outsideAgeGroup(team, '2015-12-31')).toBe(false);
  expect(outsideAgeGroup(team, '2013-12-31')).toBe(true);
  expect(outsideAgeGroup(team, '2016-01-01')).toBe(true);
  expect(outsideAgeGroup({ bornFrom: null, bornTo: null }, '1950-01-01')).toBe(false);
});
