import {
  IconTile,
  ListPanel,
  ListRow,
  Text,
  colors,
  fonts,
  radius,
  type IconName,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { firstName, joinNames } from '../../../src/lib/text';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

export default function Services() {
  const { t } = useTranslation();
  const club = useClubTime();
  const services = useQuery(queries.services);
  const row = (icon: IconName, key: string, href: Href, subtitle = t(`services.${key}.text`)) => (
    <ListRow
      leading={<IconTile name={icon} />}
      title={t(`services.${key}.title`)}
      subtitle={subtitle}
      onPress={() => router.push(href)}
    />
  );
  return (
    <Screen
      kind="tab"
      title={t('services.title')}
      subtitle={t('services.subtitle')}
      onRefresh={services.refetch}
    >
      <QueryView query={services}>
        {(data) => (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <BigTile
                icon="court"
                color={colors.blue}
                title={t('services.book.title')}
                text={joinNames(data.courtSports, t) || t('services.book.none')}
                onPress={() => router.push('/book')}
              />
              <BigTile
                icon="bus"
                color={colors.navy}
                title={t('services.trip.title')}
                text={t('services.trip.text', {
                  count: data.tripsThisMonth,
                  month: club.month(club.dayOf(data.now)),
                })}
                onPress={() => router.push('/trips')}
              />
            </View>
            <Section size="label" title={t('services.training')}>
              <ListPanel>
                {row('basketball', 'join', '/register')}
                {row('calendar', 'schedule', '/schedule')}
                {row('chart', 'dashboard', '/dashboard')}
                {row('pulse', 'recovery', '/recovery')}
              </ListPanel>
            </Section>
            <Section size="label" title={t('services.membership')}>
              <ListPanel>
                {row(
                  'refresh',
                  'renew',
                  '/membership',
                  data.membershipEndsOn
                    ? t('services.renew.until', { date: club.date(data.membershipEndsOn) })
                    : t('services.renew.none'),
                )}
                {row(
                  'users',
                  'family',
                  '/family',
                  joinNames(data.family.map(firstName), t) || t('services.family.none'),
                )}
                {row('qr', 'visitor', '/visitors')}
              </ListPanel>
            </Section>
            <Section size="label" title={t('services.club')}>
              <ListPanel>
                {row(
                  'news',
                  'news',
                  '/news',
                  data.newStories
                    ? t('services.news.count', { count: data.newStories })
                    : t('services.news.none'),
                )}
              </ListPanel>
            </Section>
          </>
        )}
      </QueryView>
    </Screen>
  );
}

function BigTile(props: {
  icon: IconName;
  color: string;
  title: string;
  text: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.title}, ${props.text}`}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: props.color },
        pressed && { opacity: 0.8 },
      ]}
    >
      <IconTile name={props.icon} tone="glass" />
      <View>
        <Text variant="cardTitle" color="white" style={{ fontFamily: fonts.semiBold }}>
          {props.title}
        </Text>
        <Text variant="caption" color="white">
          {props.text}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 148,
    padding: 16,
    borderRadius: radius.lg,
    justifyContent: 'space-between',
  },
});
