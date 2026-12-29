import { expect, test } from 'vitest';
import { mainFirst } from '../src/member/family-order';
import { formatItems, parseItems } from '../src/member/renewal-items';

test('the people to renew survive the trip through the address', () => {
  const text = formatItems([
    { memberId: 'a', plan: { id: 'yearly' } },
    { memberId: 'b', plan: { id: 'half' } },
  ]);
  expect(parseItems(text)).toEqual([
    { memberId: 'a', planId: 'yearly' },
    { memberId: 'b', planId: 'half' },
  ]);
  expect(parseItems('nonsense,,x:')).toEqual([]);
});

test('the main member comes first and the others keep their order', () => {
  const people = [
    { id: 1, type: 'AFFILIATE' as const },
    { id: 2, type: 'AFFILIATE' as const },
    { id: 3, type: 'MAIN' as const },
  ];
  expect(mainFirst(people).map(({ id }) => id)).toEqual([3, 1, 2]);
});
