import { ListPanel, Logo, Panel, Text } from '@sportex/ui';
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
      <Panel style={{ alignItems: 'center', gap: 14 }}>
        <Logo height={42} />
        <Text color="steel" style={{ textAlign: 'center', fontSize: 15, lineHeight: 23 }}>
          {t('about.text')}
        </Text>
      </Panel>
      <ListPanel>
        {facts.map(([label, value]) => (
          <View
            key={label}
            accessible
            style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15 }}
          >
            <Text color="steel">{label}</Text>
            <Text style={{ fontFamily: 'Cairo_600SemiBold' }}>{value}</Text>
          </View>
        ))}
      </ListPanel>
    </Screen>
  );
}
