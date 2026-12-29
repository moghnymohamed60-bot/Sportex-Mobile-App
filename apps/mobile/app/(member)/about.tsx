import { ListPanel, Logo, Card, Text, space } from '@sportex/ui';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Screen } from '../../src/ui/Screen';

export default function About() {
  const { t } = useTranslation();
  const facts = [
    [t('about.version'), Constants.expoConfig?.version ?? ''],
    [t('about.madeIn'), t('about.place')],
    [t('about.for'), t('about.audience')],
    [t('about.contact'), t('news.author')],
  ];
  return (
    <Screen title={t('about.title')}>
      <Card style={{ alignItems: 'center', gap: space.md }}>
        <Logo height={42} />
        <Text color="steel" style={{ textAlign: 'center' }}>
          {t('about.text')}
        </Text>
      </Card>
      <ListPanel>
        {facts.map(([label, value]) => (
          <View
            key={label}
            accessible
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: space.lg,
            }}
          >
            <Text color="steel">{label}</Text>
            <Text variant="row">{value}</Text>
          </View>
        ))}
      </ListPanel>
    </Screen>
  );
}
