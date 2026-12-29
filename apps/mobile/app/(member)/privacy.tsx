import { Icon, IconTile, ListPanel, ListRow, Text, colors, radius } from '@sportex/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { MyData } from '../../src/member/MyData';
import { Screen } from '../../src/ui/Screen';

const points = ['collect', 'use', 'access', 'rights', 'contact'] as const;

export default function Privacy() {
  const { t } = useTranslation();
  const [copying, setCopying] = useState(false);
  return (
    <Screen title={t('privacy.title')} subtitle={t('privacy.subtitle')}>
      <ListPanel>
        {points.map((point, index) => (
          <View key={point} style={styles.point}>
            <View aria-hidden style={styles.number}>
              <Text variant="chip" color="ink">
                {index + 1}
              </Text>
            </View>
            <Text style={{ flex: 1, fontSize: 14, lineHeight: 23 }}>
              {t(`privacy.points.${point}`)}
            </Text>
          </View>
        ))}
      </ListPanel>
      <ListPanel>
        <ListRow
          leading={<IconTile name="user" />}
          title={t('myData.title')}
          subtitle={t('myData.subtitle')}
          onPress={() => setCopying(true)}
        />
      </ListPanel>
      <MyData visible={copying} onClose={() => setCopying(false)} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('privacy.question')} ${t('privacy.ask')}`}
        onPress={() => router.push('/contact')}
        style={({ pressed }) => [styles.ask, pressed && { opacity: 0.7 }]}
      >
        <Icon name="chat" color={colors.ink} />
        <View style={{ flex: 1 }}>
          <Text variant="row" style={{ fontFamily: 'Cairo_600SemiBold' }}>
            {t('privacy.question')}
          </Text>
          <Text variant="caption" color="steel">
            {t('privacy.ask')}
          </Text>
        </View>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: 14, paddingVertical: 15 },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tint,
  },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
  },
});
