import type { TFunction } from 'i18next';

/** "HT" for Haya Tanany. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();

export const firstName = (name: string) => name.split(/\s+/)[0] ?? name;

/** "Ahmed, Mona and Salma" */
export function joinNames(names: string[], t: TFunction) {
  if (names.length < 2) return names[0] ?? '';
  return t('common.and', { first: names.slice(0, -1).join(', '), last: names.at(-1) });
}

/** Parts of one line, with a dot between them. */
export const dots = (...parts: (string | null | undefined | false | 0)[]) =>
  parts.filter(Boolean).join('  •  ');

/** "3rd" */
export function ordinal(value: number, t: TFunction) {
  const last = value % 10;
  const teen = value % 100 >= 11 && value % 100 <= 13;
  const form =
    teen || last > 3 || last === 0 ? 'other' : (['one', 'two', 'few'] as const)[last - 1];
  return t(`ordinal.${form ?? 'other'}`, { value });
}

export const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`.replace('-', '−'));

/** "EGP 1,500" for 150000 piastres. */
export const money = (piastres: number, t: TFunction) =>
  t('common.money', { amount: (piastres / 100).toLocaleString('en') });
