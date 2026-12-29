import { colors } from '@sportex/ui';
import { Stack } from 'expo-router';
import { PushRegistration } from '../../src/member/PushRegistration';
import { CalendarRefresh } from '../../src/member/calendar-sync';

/** Opening a link to one screen puts the tabs behind it, so Back works. */
export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  return (
    <>
      <CalendarRefresh />
      <PushRegistration />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </>
  );
}
