import type { Standings as StandingsData } from '@sportex/shared';
import { Avatar, ListPanel, MessageState, Card, Text, colors, radius, space } from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useClubTime } from '../../src/lib/club-time';
import { queries } from '../../src/lib/queries';
import { dots, initials, ordinal, signed } from '../../src/lib/text';
import { ResultMark, outcome } from '../../src/member/ResultMark';
import { TeamPicker } from '../../src/member/TeamPicker';
import { Meter } from '../../src/ui/Bars';
import { QueryView, Screen } from '../../src/ui/Screen';
import { Section } from '../../src/ui/Section';

type League = NonNullable<StandingsData['league']>;
type Entry = League['table'][number];

/** "Ahly" for Ahly U16, because every team in a league has the same age group. */
const shortTeam = (name: string) => name.replace(/ U\d+$/, '');

export default function Standings() {
  const { t } = useTranslation();
  const [team, setTeam] = useState<string>();
  const standings = useQuery({ ...queries.standings(team), placeholderData: keepPreviousData });
  const league = standings.data?.league;
  return (
    <Screen
      title={t('standings.title')}
      subtitle={league ? dots(league.name, league.season) : undefined}
      onRefresh={standings.refetch}
    >
      <QueryView query={standings}>
        {(data) =>
          data.league ? (
            <>
              <TeamPicker teams={data.teams} selected={data.league.team.id} onSelect={setTeam} />
              <Position league={data.league} />
              <NextMatch league={data.league} />
              <Results league={data.league} />
              <Scorers league={data.league} />
            </>
          ) : (
            <>
              {data.teams[0] ? (
                <TeamPicker
                  teams={data.teams}
                  selected={team ?? data.teams[0].id}
                  onSelect={setTeam}
                />
              ) : null}
              <MessageState
                icon="trophy"
                title={t('standings.none')}
                message={t('standings.noneText')}
              />
            </>
          )
        }
      </QueryView>
    </Screen>
  );
}

function Position({ league }: { league: League }) {
  const { t } = useTranslation();
  const { table, playoffPlaces, relegationPlaces } = league;
  const own = table.find((entry) => entry.own);
  if (!own) return null;
  const last = table.length;
  const place = (position: number) =>
    position <= playoffPlaces
      ? 'playoff'
      : position > last - relegationPlaces
        ? 'relegation'
        : 'middle';
  const above = table.find((entry) => entry.position === own.position - 1);
  const below = table.find((entry) => entry.position === own.position + 1);
  const leader = table[0];
  const tiles = [
    above && {
      value: t('standings.pts', { count: above.points - own.points }),
      label: t('standings.behind', { place: ordinal(above.position, t) }),
    },
    below && {
      value: t('standings.pts', { count: own.points - below.points }),
      label: t('standings.ahead', { place: ordinal(below.position, t) }),
    },
    leader &&
      !leader.own && {
        value: t('standings.pts', { count: leader.points }),
        label: t('standings.lead', { team: shortTeam(leader.name) }),
      },
  ].filter((tile) => !!tile);
  return (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        <View accessible>
          <Text variant="display" color="lime">
            {ordinal(own.position, t)}
          </Text>
          <Text color="mist">{t('standings.of', { count: last })}</Text>
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          {place(own.position) === 'middle' ? null : (
            <View
              style={[
                styles.chip,
                place(own.position) === 'relegation' && { backgroundColor: colors.redTint },
              ]}
            >
              <Text variant="chip" color={place(own.position) === 'relegation' ? 'red' : 'navy'}>
                {t(`standings.${place(own.position)}Place`)}
              </Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', gap: space.lg }}>
            <Figure
              value={[own.won, own.drawn || null, own.lost].filter((n) => n !== null).join('–')}
              label={t(own.drawn ? 'standings.wonDrawnLost' : 'standings.wonLost')}
            />
            <Figure value={`${own.points}`} label={t('standings.points')} />
            <Figure
              value={signed(own.difference)}
              label={t('standings.difference')}
              highlight={own.difference > 0}
            />
          </View>
        </View>
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          {table.map((entry) => (
            <View
              key={entry.entryId}
              accessible
              accessibilityLabel={t('standings.row', {
                place: ordinal(entry.position, t),
                team: entry.name,
                points: t('standings.pts', { count: entry.points }),
              })}
              style={[styles.cell, styles[place(entry.position)], entry.own && styles.own]}
            >
              <Text variant="row" color={entry.own ? 'navy' : 'white'}>
                {entry.position}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          {playoffPlaces ? (
            <Legend
              color="#7D8494"
              label={t('standings.playoffs', { range: range(1, playoffPlaces) })}
            />
          ) : null}
          {relegationPlaces ? (
            <Legend
              color="#D9706C"
              label={t('standings.relegation', { range: range(last - relegationPlaces + 1, last) })}
            />
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {tiles.map((tile) => (
          <View key={tile.label} accessible style={styles.tile}>
            <Text variant="row" color="white">
              {tile.value}
            </Text>
            <Text variant="caption" color="mist">
              {tile.label}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="caption" color="mist">
        {dots(
          t('standings.scored', { count: own.pointsFor }),
          t('standings.conceded', { count: own.pointsAgainst }),
        )}
      </Text>
    </View>
  );
}

const range = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

function Figure({
  value,
  label,
  highlight = false,
}: {
  value: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="title" color={highlight ? 'lime' : 'white'}>
        {value}
      </Text>
      <Text variant="caption" color="mist">
        {label}
      </Text>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
      <Text variant="caption" color="mist">
        {label}
      </Text>
    </View>
  );
}

function NextMatch({ league: { nextMatch, table, pointsWin } }: { league: League }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const own = table.find((entry) => entry.own);
  if (!nextMatch || !own) return null;
  const { opponent, lastMeeting, startsAt } = nextMatch;
  const rival: Entry | undefined = table.find(
    (entry) => entry.entryId === nextMatch.opponentEntryId,
  );
  return (
    <Section
      size="heading"
      title={t('standings.next')}
      note={nextMatch.round ? t('standings.round', { round: nextMatch.round }) : undefined}
    >
      <Card style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TeamSide name={t('standings.ourTeam')} short={own.shortName} own />
          <View style={{ alignItems: 'center' }}>
            <Text color="steel">{club.dayLabel(club.dayOf(startsAt))}</Text>
            <Text variant="title">{club.time(startsAt)}</Text>
            <Text variant="caption" color="steel">
              {dots(nextMatch.location, t(`venue.${nextMatch.venue}`))}
            </Text>
          </View>
          <TeamSide name={opponent} short={rival?.shortName ?? initials(opponent)} />
        </View>
        {lastMeeting ? (
          <View style={styles.meeting}>
            <ResultMark result={lastMeeting} size={24} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="steel">
                {dots(t('standings.lastMeeting'), club.dayMonth(club.dayOf(lastMeeting.startsAt)))}
              </Text>
              <Text variant="row">
                {t('standings.score', {
                  outcome: t(`result.${outcome(lastMeeting)}`),
                  score: `${lastMeeting.scoreFor}–${lastMeeting.scoreAgainst}`,
                  venue: t(`standings.at.${lastMeeting.venue}`),
                })}
              </Text>
            </View>
          </View>
        ) : null}
        {rival ? (
          <Text color="steel">
            {t('standings.stake', {
              team: shortTeam(rival.name),
              place: ordinal(rival.position, t),
              points: t('standings.pts', { count: rival.points }),
              total: own.points + pointsWin,
            })}
          </Text>
        ) : null}
      </Card>
    </Section>
  );
}

function TeamSide({ name, short, own = false }: { name: string; short: string; own?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: space.sm }}>
      <View style={[styles.crest, own && { backgroundColor: colors.blue }]}>
        <Text variant="row" color={own ? 'white' : 'red'}>
          {short}
        </Text>
      </View>
      <Text variant="row" style={{ textAlign: 'center' }}>
        {name}
      </Text>
    </View>
  );
}

function Results({ league: { results } }: { league: League }) {
  const { t } = useTranslation();
  const club = useClubTime();
  if (!results.length) return null;
  const count = (how: ReturnType<typeof outcome>) =>
    results.filter((result) => outcome(result) === how).length;
  return (
    <Section
      size="heading"
      title={t('standings.results')}
      note={dots(
        ...(['won', 'drawn', 'lost'] as const).map(
          (how) => count(how) > 0 && `${count(how)} ${t(`result.short.${how}`)}`,
        ),
      )}
    >
      <ListPanel>
        {results.map((result) => (
          <View key={result.id} style={styles.result}>
            <ResultMark result={result} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Text variant="row" style={{ flex: 1 }}>
                  {t('session.versus', { opponent: result.opponent })}
                </Text>
                <Text variant="row">{`${result.scoreFor}–${result.scoreAgainst}`}</Text>
              </View>
              <Text variant="caption" color="steel">
                {dots(
                  club.dayLabel(club.dayOf(result.startsAt)),
                  result.round !== null && t('standings.round', { round: result.round }),
                  t(`venue.${result.venue}`),
                )}
              </Text>
              {result.topScorer ? (
                <Text variant="chip" color="ink">
                  {t('standings.topScorer', result.topScorer)}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </ListPanel>
    </Section>
  );
}

function Scorers({ league: { scorers, results } }: { league: League }) {
  const { t } = useTranslation();
  const top = scorers[0]?.points ?? 0;
  if (!top) return null;
  return (
    <Section
      size="heading"
      title={t('standings.scorers')}
      note={t('dashboard.lastGames', { count: results.length })}
    >
      <Card style={{ paddingHorizontal: space.lg, paddingVertical: space.sm }}>
        {scorers.map((scorer, index) => (
          <View key={scorer.playerId} style={{ gap: space.sm, paddingVertical: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Text variant="row" color={scorer.you ? 'ink' : 'steel'} style={styles.rank}>
                {index + 1}
              </Text>
              <Avatar
                initials={initials(scorer.name)}
                size={32}
                tone={scorer.you ? 'blue' : 'tint'}
              />
              <View style={{ flex: 1 }}>
                <Text variant={scorer.you ? 'row' : 'label'}>
                  {scorer.you ? t('standings.you', { name: scorer.name }) : scorer.name}
                </Text>
                {scorer.position ? (
                  <Text variant="caption" color="steel">
                    {scorer.position}
                  </Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text variant="row">{scorer.points}</Text>
                <Text variant="caption" color="steel">
                  {t('dashboard.perGame', { value: (scorer.points / results.length).toFixed(1) })}
                </Text>
              </View>
            </View>
            <Meter
              height={6}
              percent={(scorer.points / top) * 100}
              color={scorer.you ? colors.blue : colors.silver}
            />
          </View>
        ))}
      </Card>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.navy,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.md,
    paddingVertical: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.lime,
  },
  cell: {
    flex: 1,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playoff: { backgroundColor: 'rgba(255, 255, 255, 0.24)' },
  middle: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  relegation: { backgroundColor: '#774953' },
  own: { backgroundColor: colors.lime },
  tile: {
    flex: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  crest: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.redTint,
  },
  meeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
  },
  result: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  rank: { width: 20, textAlign: 'center' },
});
