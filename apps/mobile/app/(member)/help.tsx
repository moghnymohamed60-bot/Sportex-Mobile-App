import { Icon, ListPanel, ListRow, IconTile, Text, touchTarget, space } from '@sportex/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Screen } from '../../src/ui/Screen';

const questions = ['password', 'details', 'schedule', 'calendar', 'delete'] as const;

/** Figma has no frame for it. */
export default function Help() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string>();
  return (
    <Screen title={t('help.title')} subtitle={t('help.subtitle')}>
      <ListPanel>
        {questions.map((key) => {
          const expanded = open === key;
          return (
            <View key={key}>
              <Pressable
                accessibilityRole="button"
                aria-expanded={expanded}
                onPress={() => setOpen(expanded ? undefined : key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  minHeight: touchTarget + 8,
                  paddingVertical: space.sm,
                }}
              >
                <Text variant="row" style={{ flex: 1 }}>
                  {t(`help.${key}.question`)}
                </Text>
                <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
                  <Icon name="chevron" />
                </View>
              </Pressable>
              {expanded ? (
                <Text color="steel" style={{ paddingBottom: space.lg }}>
                  {t(`help.${key}.answer`)}
                </Text>
              ) : null}
            </View>
          );
        })}
      </ListPanel>
      <ListPanel>
        <ListRow
          leading={<IconTile name="chat" />}
          title={t('contact.title')}
          subtitle={t('contact.subtitle')}
          onPress={() => router.push('/contact')}
        />
      </ListPanel>
    </Screen>
  );
}
