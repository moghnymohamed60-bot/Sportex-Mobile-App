import type { CalendarEntry } from './phone-calendar';

export const phoneCalendar = {
  supported: false,
  allowed: async () => false,
  write: async (_entries: CalendarEntry[]) => {},
  remove: async () => {},
};
