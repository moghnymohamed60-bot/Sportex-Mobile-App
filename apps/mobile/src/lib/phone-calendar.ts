import {
  CalendarAccessLevel,
  EntityTypes,
  ExpoCalendar,
  createCalendar,
  getCalendars,
  getDefaultCalendarSync,
  requestCalendarPermissions,
} from 'expo-calendar';
import { Platform } from 'react-native';
import { devicePrefs } from './device-prefs';

export interface CalendarEntry {
  title: string;
  startDate: Date;
  endDate: Date;
  location?: string;
  timeZone: string;
}

/** The calendar in which the phone puts new events. */
async function mainCalendar() {
  if (Platform.OS === 'ios') return getDefaultCalendarSync();
  const all = await getCalendars(EntityTypes.EVENT);
  const open = all.filter((calendar) => calendar.allowsModifications);
  return open.find((calendar) => calendar.isPrimary) ?? open[0];
}

async function removeCalendar(id: string) {
  // The person may have deleted the calendar already.
  await ExpoCalendar.get(id)
    .then((calendar) => calendar.delete())
    .catch(() => {});
}

/** The sessions live in a calendar of their own, so that it can be replaced or removed whole. */
export const phoneCalendar = {
  supported: true,
  allowed: async () => (await requestCalendarPermissions()).granted,
  async write(entries: CalendarEntry[]) {
    const source =
      Platform.OS === 'ios'
        ? getDefaultCalendarSync().source
        : { isLocalAccount: true, name: 'Sportex', type: 'LOCAL' };
    const calendar = await createCalendar({
      title: 'Sportex',
      name: 'sportex',
      color: '#176BFF',
      entityType: EntityTypes.EVENT,
      sourceId: source.id,
      source,
      ownerAccount: 'personal',
      accessLevel: CalendarAccessLevel.OWNER,
    });
    for (const entry of entries) await calendar.createEvent(entry);
    const { calendarId } = await devicePrefs.load();
    await devicePrefs.save({ calendarId: calendar.id });
    if (calendarId) await removeCalendar(calendarId);
  },
  /** Opens the phone's own form with one event filled in. */
  async addOne(entry: CalendarEntry) {
    if (!(await phoneCalendar.allowed())) return 'denied' as const;
    const calendar = await mainCalendar();
    if (!calendar) return 'denied' as const;
    const { title, startDate, endDate, location } = entry;
    await calendar.addEventWithForm({ title, startDate, endDate, location });
    return 'asked' as const;
  },
  async remove() {
    const { calendarId } = await devicePrefs.load();
    if (calendarId) await removeCalendar(calendarId);
    await devicePrefs.save({ calendarId: null });
  },
};
