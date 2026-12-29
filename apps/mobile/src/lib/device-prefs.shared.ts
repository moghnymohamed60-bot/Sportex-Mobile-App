import { z } from 'zod';

const schema = z.object({
  /** Ask for Face ID or a fingerprint when the app starts. */
  lock: z.boolean().default(false),
  /** The phone calendar that holds the sessions, when calendar sync is on. */
  calendarId: z.string().nullable().default(null),
});
export type DevicePrefs = z.infer<typeof schema>;

export const noPrefs: DevicePrefs = { lock: false, calendarId: null };

export function parsePrefs(saved: string | null): DevicePrefs {
  try {
    return schema.parse(JSON.parse(saved ?? ''));
  } catch {
    return noPrefs;
  }
}
