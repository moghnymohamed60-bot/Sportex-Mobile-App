import { Button, MessageState, colors } from '@sportex/ui';
import { usePathname } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Locked } from './Locked';
import { Splash } from './Splash';
import { useSession } from './session';

/**
 * Holds the screens back until the saved login has been checked. The address stays as it was,
 * so a link or a notification still opens its own screen afterwards.
 */
export function Gate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { status, restore, signOut } = useSession();
  const pathname = usePathname();
  // The splash plays when the app starts, not when a link opens one screen.
  const [splash, setSplash] = useState(pathname === '/');
  const finish = useCallback(() => setSplash(false), []);

  if (splash) return <Splash onDone={finish} />;
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.navy }} />;
  if (status === 'locked') return <Locked />;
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
          style={{ marginBottom: 40 }}
        />
      </View>
    );
  }
  return children;
}
