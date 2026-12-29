import type { Sport, SportList } from '@sportex/shared';
import {
  Icon,
  IconTile,
  ListPanel,
  ListRow,
  MessageState,
  Text,
  colors,
  fonts,
  radius,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { SportTile, sportIcon } from '../../../src/member/SportTile';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

type Item = SportList['sports'][number];

const openTeams = ({ id }: Sport) =>
  router.push({ pathname: '/register/[sport]', params: { sport: id } });
/** A sport with one programme has nothing to choose, so it goes straight to the confirmation. */
const open = (sport: Item) =>
  sport.programmeId
    ? router.push({
        pathname: '/register/[sport]/[team]',
        params: { sport: sport.id, team: sport.programmeId },
      })
    : openTeams(sport);

export default function Sports() {
  const { t } = useTranslation();
  const list = useQuery(queries.sports);
  const count = list.data?.sports.length;
  return (
    <Screen
      title={t('register.title')}
      subtitle={count ? dots(t('register.subtitle', { count }), t('register.byAge')) : undefined}
      onRefresh={list.refetch}
    >
      <QueryView query={list}>
        {({ sports, waiting }) => {
          if (!sports.length) {
            return (
              <MessageState
                icon="ball"
                title={t('register.empty')}
                message={t('register.emptyText')}
              />
            );
          }
          const teamSports = sports.filter(
            ({ category, playsIn }) => category === 'TEAM' && !playsIn,
          );
          const others = sports.filter(
            ({ category, playsIn }) => category === 'INDIVIDUAL' && !playsIn,
          );
          return (
            <>
              {sports
                .filter(({ playsIn }) => playsIn)
                .map((sport) => (
                  <YourSport key={sport.id} sport={sport} />
                ))}
              {waiting.length ? (
                <Section size="label" title={t('register.waiting')}>
                  <ListPanel>
                    {waiting.map((one) => (
                      <ListRow
                        key={one.id}
                        leading={<IconTile name={sportIcon(one.sport.slug)} tone="amber" />}
                        title={dots(one.sport.name, one.team.name)}
                        subtitle={one.member.fullName}
                        onPress={() =>
                          router.push({
                            pathname: '/register/status/[id]',
                            params: { id: one.id },
                          })
                        }
                      />
                    ))}
                  </ListPanel>
                </Section>
              ) : null}
              {teamSports.length ? (
                <Section
                  size="heading"
                  title={t('register.team')}
                  note={t('register.count', { count: teamSports.length })}
                >
                  <View style={styles.grid}>
                    {teamSports.map((sport) => (
                      <SportTile
                        key={sport.id}
                        sport={sport}
                        text={t('register.teamText')}
                        onPress={() => open(sport)}
                      />
                    ))}
                  </View>
                </Section>
              ) : null}
              {others.length ? (
                <Section
                  size="heading"
                  title={t('register.individual')}
                  note={t('register.count', { count: others.length })}
                >
                  <ListPanel>
                    {others.map((sport) => (
                      <ListRow
                        key={sport.id}
                        leading={<IconTile name={sportIcon(sport.slug)} />}
                        title={sport.name}
                        subtitle={t(sport.hasTeams ? 'register.both' : 'register.training')}
                        onPress={() => open(sport)}
                      />
                    ))}
                  </ListPanel>
                </Section>
              ) : null}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function YourSport({ sport }: { sport: Item }) {
  const { t } = useTranslation();
  const text = dots(t('register.playsIn', { team: sport.playsIn }), t('register.others'));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('register.yours')}, ${sport.name}, ${text}`}
      onPress={() => openTeams(sport)}
      style={({ pressed }) => [styles.yours, pressed && { opacity: 0.8 }]}
    >
      <View style={styles.yoursIcon}>
        <Icon name={sportIcon(sport.slug)} size={24} color={colors.ink} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="caption" color="lime">
          {t('register.yours')}
        </Text>
        <Text variant="cardTitle" color="white" style={styles.yoursName}>
          {sport.name}
        </Text>
        <Text variant="caption" color="mist">
          {text}
        </Text>
      </View>
      <Icon name="chevron" color={colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  yours: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: radius.xl,
    backgroundColor: colors.navy,
  },
  yoursIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  yoursName: { fontFamily: fonts.bold, fontSize: 20 },
});
