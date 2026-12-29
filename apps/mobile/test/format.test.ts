import { createInstance, type TFunction } from 'i18next';
import { beforeAll, expect, test } from 'vitest';
import en from '../src/i18n/en.json';
import { createClubTime, money, type ClubTime } from '../src/lib/format';
import { initials, joinNames, ordinal, signed } from '../src/lib/text';

let t: TFunction;
let cairo: ClubTime;

beforeAll(async () => {
  const i18n = createInstance();
  t = await i18n.init({
    lng: 'en',
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
  });
  cairo = createClubTime('Africa/Cairo', 'en', t);
});

test('days and times follow the club, not the phone', () => {
  // 22:30 UTC on Friday is already Saturday in Cairo.
  expect(cairo.dayOf('2026-12-04T22:30:00Z')).toBe('2026-12-05');
  expect(cairo.time('2026-12-04T22:30:00Z')).toBe('12:30 AM');
  expect(cairo.dayLabel('2026-12-05')).toBe('Sat 5 Dec');
  expect(cairo.date('2010-03-14')).toBe('14 Mar 2010');
});

test('Cairo summer time is applied', () => {
  expect(cairo.time('2026-01-15T15:00:00Z')).toBe('5:00 PM');
  expect(cairo.time('2026-07-15T15:00:00Z')).toBe('6:00 PM');
});

test('a time range names AM or PM once when both ends share it', () => {
  const range = (from: string, to: string) =>
    cairo.range({ startsAt: `2026-12-05T${from}:00Z`, endsAt: `2026-12-05T${to}:00Z` });
  expect(range('15:00', '16:00')).toBe('5:00 – 6:00 PM');
  expect(range('08:00', '10:00')).toBe('10:00 AM – 12:00 PM');
});

test('how long ago counts club days', () => {
  const ago = (at: string) => cairo.ago(at, '2026-12-05T07:00:00Z');
  expect(ago('2026-12-05T06:59:30Z')).toBe('Just now');
  expect(ago('2026-12-05T06:15:00Z')).toBe('45 min ago');
  expect(ago('2026-12-05T04:00:00Z')).toBe('3 h ago');
  expect(ago('2026-12-04T21:00:00Z')).toBe('Yesterday');
  expect(ago('2026-12-03T10:00:00Z')).toBe('2 days ago');
  expect(ago('2026-12-01T10:00:00Z')).toBe('1 Dec');
});

test('money has the currency first and no empty decimals', () => {
  expect(money(45_000, t)).toBe('EGP 450');
  expect(money(240_000, t)).toBe('EGP 2,400');
});

test('text helpers', () => {
  expect(initials('Haya Tanany')).toBe('HT');
  expect(joinNames(['Ahmed', 'Mona', 'Salma'], t)).toBe('Ahmed, Mona and Salma');
  expect(joinNames([], t)).toBe('');
  expect([1, 2, 3, 4, 11, 12, 13, 21, 112].map((n) => ordinal(n, t))).toEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '112th',
  ]);
  expect([5, 0, -5].map(signed)).toEqual(['+5', '0', '−5']);
});

test('booked hours in a row become one range', () => {
  const hour = (at: number) => new Date(Date.UTC(2026, 11, 5, at)).toISOString();
  expect(cairo.hourRanges([hour(15)])).toBe('5:00 – 6:00 PM');
  expect(cairo.hourRanges([hour(18), hour(15), hour(16)])).toBe('5:00 – 7:00 PM, 8:00 – 9:00 PM');
  expect(cairo.hourRanges([hour(9)])).toBe('11:00 AM – 12:00 PM');
  expect(cairo.month('2026-09-01')).toBe('Sep');
});
