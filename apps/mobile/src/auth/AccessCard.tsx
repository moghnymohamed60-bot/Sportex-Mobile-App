import { BackButton, Card, Logo, Text, colors } from '@sportex/ui';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** The layout of the password reset screens: logo, back button and one card. */
export function AccessCard({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 7, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.top}>
        <Logo height={37.5} />
        <View style={styles.back}>
          <BackButton label={t('common.back')} onPress={back} />
        </View>
      </View>
      <Card style={styles.card}>
        <Text variant="chip" color="ink" style={{ fontFamily: 'Cairo_600SemiBold' }}>
          {t('reset.eyebrow')}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {children}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  top: { height: 44, marginBottom: 15, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', start: 28, top: 0 },
  card: { marginHorizontal: 30, gap: 10 },
});
