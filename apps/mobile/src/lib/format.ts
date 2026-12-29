import { addDays, todayIn, type Session } from '@sportex/shared';
import type { TFunction } from 'i18next';

/** The one place that turns money, days and times into text. */

/** "EGP 1,500" for 150000 piastres. */
export const money = (piastres: number, t: TFunction) =>
  t('common.money', { amount: (piastres / 100).toLocaleString('en') });

/** "14 March 2010" for the calendar day 2010-03-14. */
export const longDate = (day: string, language: string) =>
  new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));

type Width = 'short' | 'long';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Every date and time is shown in the club's time zone, also when the phone is elsewhere. */
export function createClubTime(timeZone: string, language: string, t: TFunction) {
  const cache = new Map<string, Intl.DateTimeFormat>();
  const format = (locale: string, options: Intl.DateTimeFormatOptions) => {
    const key = JSON.stringify([locale, options]);
    const found = cache.get(key) ?? new Intl.DateTimeFormat(locale, options);
    cache.set(key, found);
    return found;
  };
  const date = (day: string, options: Intl.DateTimeFormatOptions) =>
    // Each call asks for one part only. British English would shorten September to "Sept".
    format(language === 'en' ? 'en-US' : language, { ...options, timeZone: 'UTC' }).format(
      new Date(`${day}T00:00:00Z`),
    );

  const dayOf = (at: string) => todayIn(timeZone, new Date(at));
  const weekday = (day: string, width: Width = 'short') => date(day, { weekday: width });
  const month = (day: string, width: Width = 'short') => date(day, { month: width });
  const dayNumber = (day: string) => date(day, { day: 'numeric' });
  /** "5 Dec" */
  const dayMonth = (day: string, width: Width = 'short') =>
    `${dayNumber(day)} ${month(day, width)}`;
  /** "Sat 5 Dec" */
  const dayLabel = (day: string, width: Width = 'short') =>
    `${weekday(day, width)} ${dayMonth(day, width)}`;

  const clock = (at: Date, zone: string) => {
    const parts = format(language === 'en' ? 'en-US' : language, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: zone,
    }).formatToParts(at);
    const of = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    return { time: `${of('hour')}:${of('minute')}`, period: of('dayPeriod') };
  };
  /** The time and AM or PM apart, for the time tile. */
  const timeParts = (at: string) => clock(new Date(at), timeZone);
  const time = (at: string) => {
    const parts = timeParts(at);
    return `${parts.time} ${parts.period}`;
  };

  /** "10:00 AM – 12:00 PM", or "5:00 – 6:00 PM" when both are in the same half of the day. */
  const range = ({ startsAt, endsAt }: Pick<Session, 'startsAt' | 'endsAt'>) => {
    const [from, to] = [timeParts(startsAt), timeParts(endsAt)];
    const start = from.period === to.period ? from.time : `${from.time} ${from.period}`;
    return `${start} – ${to.time} ${to.period}`;
  };

  return {
    dayOf,
    weekday,
    month,
    dayNumber,
    dayMonth,
    dayLabel,
    /** "14 Mar 2010" */
    date: (day: string) => `${dayMonth(day)} ${day.slice(0, 4)}`,
    timeParts,
    time,
    /** "6:15" for the wall-clock time 18:15. */
    wallClock: (hhmm: string) => clock(new Date(`2000-01-01T${hhmm}:00Z`), 'UTC').time,
    /** "5:00 PM" for the wall-clock time 17:00. */
    wallTime: (hhmm: string) => {
      const parts = clock(new Date(`2000-01-01T${hhmm}:00Z`), 'UTC');
      return `${parts.time} ${parts.period}`;
    },
    range,
    /** "5:00 – 7:00 PM, 8:00 – 9:00 PM" for the starts of booked hours. Hours in a row become one range. */
    hourRanges(hours: string[]) {
      const ranges: { from: number; to: number }[] = [];
      for (const at of hours.map(Date.parse).sort((a, b) => a - b)) {
        const last = ranges.at(-1);
        if (last?.to === at) last.to += HOUR;
        else ranges.push({ from: at, to: at + HOUR });
      }
      return ranges
        .map(({ from, to }) =>
          range({ startsAt: new Date(from).toISOString(), endsAt: new Date(to).toISOString() }),
        )
        .join(', ');
    },
    /** "Just now", "3 h ago", "Yesterday", "2 days ago", then the date. */
    ago(at: string, now: string) {
      const passed = Date.parse(now) - Date.parse(at);
      if (passed < MINUTE) return t('time.now');
      if (passed < HOUR) return t('time.minutes', { count: Math.floor(passed / MINUTE) });
      const [then, today] = [dayOf(at), dayOf(now)];
      if (then === today) return t('time.hours', { count: Math.floor(passed / HOUR) });
      if (then === addDays(today, -1)) return t('time.yesterday');
      if (then === addDays(today, -2)) return t('time.days', { count: 2 });
      return dayMonth(then);
    },
  };
}

export type ClubTime = ReturnType<typeof createClubTime>;
