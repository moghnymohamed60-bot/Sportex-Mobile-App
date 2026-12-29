import { i18n } from '../i18n';
import * as format from './format';

/** "14 March 2010" for the calendar day 2010-03-14. */
export const longDate = (day: string) => format.longDate(day, i18n.language);

/** The calendar day as YYYY-MM-DD, or null when there is no such past day. */
export function pastDay(day: string, month: string, year: string): string | null {
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00Z`);
  const real = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
  return real && Number(year) >= 1900 && date <= new Date() ? iso : null;
}
