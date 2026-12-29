import { Stack } from 'expo-router';
import { PushRegistration } from '../../src/lib/PushRegistration';
import { stackOptions } from '../../src/ui/stack';
import { CalendarRefresh } from '../../src/member/calendar-sync';

/** Opening a link to one screen puts the tabs behind it, so Back works. */
export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  return (
    <>
      <CalendarRefresh />
      <PushRegistration />
      <Stack screenOptions={stackOptions} />
    </>
  );
}
