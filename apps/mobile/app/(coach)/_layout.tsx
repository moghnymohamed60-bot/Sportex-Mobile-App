import { colors } from '@sportex/ui';
import { Stack } from 'expo-router';
import { PushRegistration } from '../../src/lib/PushRegistration';

/** Opening a link to one screen puts the tabs behind it, so Back works. */
export const unstable_settings = { anchor: 'coach/(tabs)' };

export default function Layout() {
  return (
    <>
      <PushRegistration />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </>
  );
}
