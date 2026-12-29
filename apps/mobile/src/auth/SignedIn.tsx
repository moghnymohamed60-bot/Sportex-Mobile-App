import { Button, Header, Text, colors, gutter, space } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from './session';

/** Shows who is logged in until the real home screens arrive in phases 4 and 8. */
export function SignedIn({ message }: { message?: string }) {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const { user, signOut } = useSession();
  return (
    <View
      style={{
        flex: 1,
        padding: gutter,
        paddingTop: top + 4,
        gap: space.xxl,
        backgroundColor: colors.bg,
      }}
    >
      <Header title={user?.fullName ?? ''} subtitle={user?.club.name} />
      {message ? <Text color="steel">{message}</Text> : null}
      <Button title={t('auth.logOut')} variant="secondary" onPress={() => void signOut()} />
    </View>
  );
}
