import { Button, Icon, Logo, Text, colors, space } from '@sportex/ui';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSession } from './session';

/** Waits for Face ID or a fingerprint. Figma has no frame for it. */
export function Locked() {
  const { t } = useTranslation();
  const { unlock, signOut } = useSession();
  const open = () => void unlock(t('lock.prompt'));
  useEffect(() => {
    void unlock(t('lock.prompt'));
  }, [unlock, t]);
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.lg,
        padding: space.xl,
        backgroundColor: colors.bg,
      }}
    >
      <Logo height={44} />
      <Icon name="lock" size={32} color={colors.ink} />
      <Text variant="cardTitle" accessibilityRole="header">
        {t('lock.title')}
      </Text>
      <Button title={t('lock.open')} onPress={open} style={{ alignSelf: 'stretch' }} />
      <Button title={t('lock.password')} variant="link" onPress={() => void signOut()} />
    </View>
  );
}
