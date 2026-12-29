import type { CalendarEntry } from './phone-calendar';

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, '');
const text = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

export const phoneCalendar = {
  supported: false,
  allowed: async () => false,
  write: async (_entries: CalendarEntry[]) => {},
  /** A browser can't open the calendar, so it downloads an event file that every calendar reads. */
  async addOne({
    title,
    startDate,
    endDate,
    location,
  }: CalendarEntry): Promise<'asked' | 'denied'> {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sportex//EN',
      'BEGIN:VEVENT',
      `UID:${stamp(startDate)}@sportex`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(startDate)}`,
      `DTEND:${stamp(endDate)}`,
      `SUMMARY:${text(title)}`,
      ...(location ? [`LOCATION:${text(location)}`] : []),
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'check-up.ics';
    link.click();
    URL.revokeObjectURL(url);
    return 'asked';
  },
  remove: async () => {},
};
