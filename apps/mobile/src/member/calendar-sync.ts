import { addDays } from '@sportex/shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '../auth/session';
import { devicePrefs } from '../lib/device-prefs';
import { phoneCalendar } from '../lib/phone-calendar';
import { queries } from '../lib/queries';
import { queryClient } from '../lib/query-client';
import { sessionTitle } from './sessions';

const WEEKS = 4;

/** Copies the sessions of this week and the next three to the phone calendar. */
export function useCalendarSync() {
  const { t } = useTranslation();
  const timeZone = useSession((state) => state.user?.club.timezone ?? 'Africa/Cairo');
  return async () => {
    const first = await queryClient.fetchQuery(queries.schedule());
    const days = Array.from({ length: WEEKS - 1 }, (_, week) =>
      addDays(first.today, (week + 1) * 7),
    );
    const later = await Promise.all(
      days.map((day) => queryClient.fetchQuery(queries.schedule(day))),
    );
    const sessions = [first, ...later]
      .flatMap((week) => week.days.flatMap((day) => day.sessions))
      .filter((session) => session.type !== 'REST');
    await phoneCalendar.write(
      sessions.map((session) => ({
        title: sessionTitle(session, t),
        startDate: new Date(session.startsAt),
        endDate: new Date(session.endsAt),
        location: session.location ?? undefined,
        timeZone,
      })),
    );
  };
}

/** Brings the phone calendar up to date once each time the app starts. */
export function CalendarRefresh() {
  const sync = useCalendarSync();
  useEffect(() => {
    void devicePrefs.load().then(async ({ calendarId }) => {
      // A failure here keeps the calendar from last time.
      if (calendarId) await sync().catch(() => {});
    });
    // Only at the start. `sync` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
