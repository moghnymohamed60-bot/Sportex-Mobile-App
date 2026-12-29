import { Button, MessageState, colors } from '@sportex/ui';
import { Redirect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Splash } from '../src/auth/Splash';
import { areaOf, useSession } from '../src/auth/session';

const homes = { member: '/home', coach: '/coach', console: '/web-console' } as const;

/** The splash plays once each time the app starts, not after logging in or out. */
let played = false;

export default function Index() {
  const { t } = useTranslation();
  const { status, user, restore, signOut } = useSession();
  const [done, setDone] = useState(played);
  const finish = useCallback(() => {
    played = true;
    setDone(true);
  }, []);

  if (!done) return <Splash onDone={finish} />;
  if (status === 'offline') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <MessageState
          title={t('states.offline.title')}
          message={t('states.offline.message')}
          action={{ label: t('common.retry'), onPress: () => void restore() }}
        />
        <Button
          title={t('auth.logOut')}
          variant="link"
          onPress={() => void signOut()}
          style={{ marginBottom: 42 }}
        />
      </View>
    );
  }
  const area = areaOf(user);
  if (status === 'in' && area) return <Redirect href={homes[area]} />;
  if (status === 'out') return <Redirect href="/login" />;
  return <View style={{ flex: 1, backgroundColor: colors.navy }} />;
}
