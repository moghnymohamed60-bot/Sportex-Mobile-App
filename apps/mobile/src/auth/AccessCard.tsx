import { BackButton, Card, Logo, Text, colors, gutter, space } from '@sportex/ui';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A page before login: back button, then the logo or a title beside it. */
export function AccessPage({ title, children }: { title?: string; children: ReactNode }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + space.sm,
        paddingBottom: insets.bottom + space.xxl,
      }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.top}>
        {title ? (
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
        ) : (
          <Logo height={37.5} />
        )}
        <View style={styles.back}>
          <BackButton label={t('common.back')} onPress={back} />
        </View>
      </View>
      {children}
    </ScrollView>
  );
}

/** The layout of the password reset screens: the page with one card. */
export function AccessCard({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <AccessPage>
      <Card style={styles.card}>
        <Text variant="chip" color="ink">
          {t('reset.eyebrow')}
        </Text>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {children}
      </Card>
    </AccessPage>
  );
}

const styles = StyleSheet.create({
  top: { height: 44, marginBottom: space.lg, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', start: gutter, top: 0 },
  card: { marginHorizontal: gutter, gap: space.md },
});
