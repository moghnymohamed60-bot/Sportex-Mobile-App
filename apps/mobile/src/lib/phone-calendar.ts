import {
  CalendarAccessLevel,
  EntityTypes,
  ExpoCalendar,
  createCalendar,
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
  async remove() {
    const { calendarId } = await devicePrefs.load();
    if (calendarId) await removeCalendar(calendarId);
    await devicePrefs.save({ calendarId: null });
  },
};
