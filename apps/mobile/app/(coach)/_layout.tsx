import { Stack } from 'expo-router';
import { PushRegistration } from '../../src/lib/PushRegistration';
import { stackOptions } from '../../src/ui/stack';

/** Opening a link to one screen puts the tabs behind it, so Back works. */
export const unstable_settings = { anchor: 'coach/(tabs)' };

export default function Layout() {
  return (
    <>
      <PushRegistration />
      <Stack screenOptions={stackOptions} />
    </>
  );
}
