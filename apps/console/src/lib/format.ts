import { i18n } from '@/i18n';

const locale = () => (i18n.language === 'en' ? 'en-GB' : i18n.language);
const format = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(), options).format(
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value),
  );

/** Instants are shown in the time of the club, wherever the computer is. */
export const clubFormat = (timeZone: string) => {
  /** A calendar day such as 2026-12-05 is the same everywhere. */
  const zone = (value: string) => (value.length === 10 ? 'UTC' : timeZone);
  return {
    /** "Sat 5 Dec" */
    day: (value: string) =>
      format(value, { weekday: 'short', day: 'numeric', month: 'short', timeZone: zone(value) }),
    /** "5 Dec 2026" */
    date: (value: string) =>
      format(value, { day: 'numeric', month: 'short', year: 'numeric', timeZone: zone(value) }),
    /** "Saturday 5 December 2026" */
    longDay: (value: string) =>
      format(value, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: zone(value),
      }).replace(',', ''),
    /** "09:41" */
    time: (value: string) =>
      format(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }),
    /** "Sat 5 Dec, 11:20" */
    moment: (value: string) =>
      format(value, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone,
      }).replace(/,(?=[^,]*,)/, ''),
    /** The hour of the day, 0 to 23. */
    hour: (value: string) => Number(format(value, { hour: '2-digit', hourCycle: 'h23', timeZone })),
  };
};

/** "HT" for Haya Tanany. Titles such as "Dr." don't count. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => !word.endsWith('.'))
    .slice(0, 2)
    .map((word) => word[0] ?? '')
    .join('')
    .toUpperCase();

export const firstName = (name: string) =>
  name.split(/\s+/).find((word) => !word.endsWith('.')) ?? name;

/** "1,500" for 150000 piastres. */
export const pounds = (piastres: number) => (piastres / 100).toLocaleString('en');

/** Parts of one line, with a dot between them. */
export const dots = (...parts: (string | null | undefined | false)[]) =>
  parts.filter(Boolean).join(' • ');
