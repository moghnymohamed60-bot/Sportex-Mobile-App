import type { LeagueRow, MatchRef } from '@sportex/shared';
import {
  Avatar,
  Button,
  ListPanel,
  ListRow,
  MessageState,
  Panel,
  Text,
  colors,
  radius,
} from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { recordOf, versus } from '../../../../src/coach/match-text';
import { CoachTeams, NoTeam, useCoachTeam } from '../../../../src/coach/team';
import { useClubTime } from '../../../../src/lib/club-time';
import { queries } from '../../../../src/lib/queries';
import { dots, ordinal, signed } from '../../../../src/lib/text';
import { ResultMark } from '../../../../src/member/ResultMark';
import { QueryView, Screen } from '../../../../src/ui/Screen';
import { Section } from '../../../../src/ui/Section';

const open = (matchId: string) =>
  router.push({ pathname: '/coach/matches/[matchId]', params: { matchId } });

export default function Results() {
  const { t } = useTranslation();
  const club = useClubTime();
  const results = useQuery({
    ...queries.coach.results(useCoachTeam()),
    placeholderData: keepPreviousData,
  });
  const data = results.data;
  return (
    <Screen
      kind="tab"
      title={t('coach.results.title')}
      subtitle={data?.league ? dots(data.league.name, data.league.season) : data?.team?.name}
      onRefresh={results.refetch}
    >
      <QueryView query={results}>
        {({ teams, team, league, missing, nextMatch, results: played }) => {
          if (!team) return <NoTeam />;
          return (
            <>
              <CoachTeams teams={teams} team={team} />
              {league ? <Standing league={league} /> : null}
              {missing.length ? (
                <Section size="heading" title={t('coach.results.missing')}>
                  {missing.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </Section>
              ) : null}
              {nextMatch ? (
                <Section
                  size="heading"
                  title={t('coach.results.next')}
                  note={
                    nextMatch.round ? t('standings.round', { round: nextMatch.round }) : undefined
                  }
                >
                  <MatchCard match={nextMatch} />
                </Section>
              ) : null}
              {played.length ? (
                <Section size="heading" title={t('standings.results')}>
                  <ListPanel>
                    {played.map((match) => (
                      <ListRow
                        key={match.id}
                        leading={<ResultMark result={match} />}
                        title={versus(match, t)}
                        subtitle={dots(
                          club.dayMonth(club.dayOf(match.startsAt)),
                          t(`venue.${match.venue}`),
                        )}
                        value={`${match.scoreFor}–${match.scoreAgainst}`}
                        onPress={() => open(match.id)}
                      />
                    ))}
                  </ListPanel>
                </Section>
              ) : null}
              {played.length || nextMatch || missing.length ? null : (
                <MessageState
                  icon="trophy"
                  title={t('coach.results.none')}
                  message={t('coach.results.noneText')}
                />
              )}
            </>
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Standing({ league }: { league: LeagueRow }) {
  const { t } = useTranslation();
  const facts = [
    { value: ordinal(league.position, t), label: t('standings.of', { count: league.of }) },
    {
      value: recordOf(league),
      label: t(league.drawn ? 'standings.wonDrawnLost' : 'standings.wonLost'),
    },
    { value: `${league.points}`, label: t('standings.points') },
    { value: signed(league.difference), label: t('standings.difference') },
  ];
  return (
    <View style={styles.card}>
      {facts.map(({ value, label }, index) => (
        <View key={label} accessible style={{ flex: 1 }}>
          <Text variant="sheetTitle" color={index ? 'white' : 'lime'}>
            {value}
          </Text>
          <Text variant="caption" color="mist" style={{ fontSize: 11 }}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function MatchCard({ match }: { match: MatchRef }) {
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Panel style={{ gap: 14, padding: 18 }}>
      <Text variant="caption" color="steel" style={{ fontSize: 13 }}>
        {dots(
          club.dayLabel(club.dayOf(match.startsAt)),
          club.time(match.startsAt),
          match.location,
          t(`venue.${match.venue}`),
        )}
      </Text>
      <View style={styles.teams}>
        <Avatar initials={match.teamShort} tone="blue" />
        <Text variant="row" style={{ flex: 1 }}>
          {t('standings.ourTeam')}
        </Text>
        <Text variant="caption" color="steel" style={{ fontFamily: 'Cairo_600SemiBold' }}>
          {t('coach.results.vs')}
        </Text>
        <Text variant="row" style={{ flex: 1, textAlign: 'right' }}>
          {match.opponent}
        </Text>
        <Avatar initials={match.opponentShort} tone="red" />
      </View>
      <Button
        size="bar"
        icon="trophy"
        title={t('coach.results.record')}
        label={`${t('coach.results.record')}, ${versus(match, t)}`}
        onPress={() => open(match.id)}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderRadius: radius.xl,
    backgroundColor: colors.navy,
  },
  teams: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
