import { Button, Logo, colors, gutter } from '@sportex/ui';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

/** Replaced by the log in screen in phase 3. */
export default function Index() {
  const { t } = useTranslation();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 32,
        padding: gutter,
        backgroundColor: colors.bg,
      }}
    >
      <Logo height={72} tagline={t('app.tagline')} />
      {__DEV__ ? (
        <Button
          title="Component gallery"
          variant="link"
          onPress={() => router.push('/gallery/success-button')}
        />
      ) : null}
    </View>
  );
}
