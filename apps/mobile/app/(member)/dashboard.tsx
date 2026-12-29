import type { Dashboard as DashboardData } from '@sportex/shared';
import {
  Avatar,
  Badge,
  ListPanel,
  MessageState,
  Panel,
  Text,
  colors,
  radius,
  touchTarget,
} from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSession } from '../../src/auth/session';
import { useClubTime } from '../../src/lib/club-time';
import { queries } from '../../src/lib/queries';
import { dots, initials, signed } from '../../src/lib/text';
import { TeamPicker } from '../../src/member/TeamPicker';
import { TimeTile, sessionTitle } from '../../src/member/sessions';
import { ResultMark } from '../../src/member/ResultMark';
import { Columns, Meter } from '../../src/ui/Bars';
import { QueryView, Screen } from '../../src/ui/Screen';
import { Section } from '../../src/ui/Section';

type Player = NonNullable<DashboardData['player']>;

export default function Dashboard() {
  const { t } = useTranslation();
  const [team, setTeam] = useState<string>();
  const name = useSession((state) => state.user?.fullName ?? '');
  const dashboard = useQuery({ ...queries.dashboard(team), placeholderData: keepPreviousData });
  const player = dashboard.data?.player;
  return (
    <Screen
      title={t('dashboard.title')}
      subtitle={
        player
          ? dots(player.team.name, t('dashboard.season', { season: player.team.season }))
          : undefined
      }
      trailing={<Avatar initials={initials(name)} size={44} />}
      onRefresh={dashboard.refetch}
    >
      <QueryView query={dashboard}>
        {(data) =>
          data.player ? (
            <>
              <TeamPicker teams={data.teams} selected={data.player.team.id} onSelect={setTeam} />
              <Content player={data.player} today={data.today} />
            </>
          ) : (
            <MessageState
              icon="chart"
              title={t('dashboard.noTeam')}
              message={t('dashboard.noTeamText')}
            />
          )
        }
      </QueryView>
    </Screen>
  );
}

function Content({ player, today }: { player: Player; today: string }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { ratings, skills, feedback, lastGames, attendance, upNext } = player;
  const points = lastGames.reduce((sum, game) => sum + game.points, 0);
  const assists = lastGames.reduce((sum, game) => sum + game.assists, 0);
  return (
    <>
      <PlayerCard player={player} />
      <Section
        size="heading"
        title={t('dashboard.upNext')}
        action={{ label: t('dashboard.seeWeek'), onPress: () => router.push('/schedule') }}
      >
        {upNext.length ? (
          <ListPanel>
            {upNext.map((session, index) => {
              const day = club.dayOf(session.startsAt);
              const title = sessionTitle(session, t);
              const when = dots(
                session.location,
                day === today ? t('time.today') : club.dayLabel(day),
              );
              return (
                <Pressable
                  key={session.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${title}, ${club.time(session.startsAt)}, ${when}`}
                  onPress={() => router.push({ pathname: '/schedule', params: { day } })}
                  style={({ pressed }) => [styles.next, pressed && { opacity: 0.6 }]}
                >
                  <TimeTile at={session.startsAt} solid={index === 0} />
                  <View style={{ flex: 1 }}>
                    <Text variant="row">{title}</Text>
                    <Text variant="caption" color="steel">
                      {when}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ListPanel>
        ) : (
          <Panel>
            <Text color="steel">{t('dashboard.nothingNext')}</Text>
          </Panel>
        )}
      </Section>
      {ratings.length ? (
        <Panel style={{ gap: 14 }}>
          <Title
            title={t('dashboard.ratings')}
            note={t('dashboard.lastMatches', { count: ratings.length })}
          />
          <Columns
            columns={ratings.map((rating) => ({
              key: rating.id,
              value: `${rating.percent}%`,
              label: club.dayMonth(club.dayOf(rating.startsAt)),
              // Ratings sit close together, so the scale starts at 60%.
              size: Math.max(0, (rating.percent - 60) / 28),
            }))}
          />
        </Panel>
      ) : null}
      {skills ? (
        <Panel style={{ gap: 14 }}>
          <Title
            title={t('dashboard.skills')}
            note={
              skills.previousMonth
                ? t('dashboard.versus', { month: club.month(skills.previousMonth, 'long') })
                : undefined
            }
          />
          {skills.items.map((skill) => (
            <View
              key={skill.name}
              accessible
              accessibilityLabel={[
                `${t(`skills.${skill.name}`)} ${skill.percent}%`,
                skill.change === null ? '' : signed(skill.change),
              ].join(' ')}
              style={{ gap: 6 }}
            >
              <View style={styles.skill}>
                <Text variant="row" style={{ flex: 1, fontSize: 14 }}>
                  {t(`skills.${skill.name}`)}
                </Text>
                {skill.change === null ? null : (
                  <Badge
                    tone={skill.change < 0 ? 'danger' : skill.change > 0 ? 'positive' : 'info'}
                    label={signed(skill.change)}
                  />
                )}
                <Text variant="row" style={{ fontFamily: 'Cairo_700Bold' }}>
                  {skill.percent}%
                </Text>
              </View>
              <Meter percent={skill.percent} />
            </View>
          ))}
        </Panel>
      ) : null}
      {feedback ? (
        <Panel style={{ backgroundColor: colors.tint, borderWidth: 0, gap: 14 }}>
          <Text variant="label" color="ink">
            {t('dashboard.feedback')}
          </Text>
          <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 16, lineHeight: 26 }}>
            {feedback.body}
          </Text>
          <View style={styles.coach}>
            <Avatar initials={initials(feedback.coach)} size={32} tone="white" />
            <Text variant="caption" color="steel" style={{ flex: 1 }}>
              {dots(
                t('dashboard.coach', { name: feedback.coach }),
                club.dayMonth(club.dayOf(feedback.createdAt)),
              )}
            </Text>
          </View>
        </Panel>
      ) : null}
      {lastGames.length ? (
        <Panel style={{ paddingBottom: 8 }}>
          <Text style={styles.panelTitle} accessibilityRole="header">
            {t('dashboard.lastGames', { count: lastGames.length })}
          </Text>
          <Text variant="caption" color="steel">
            {dots(
              t('dashboard.points', { count: points }),
              t('dashboard.assists', { count: assists }),
              t('dashboard.perGame', { value: (points / lastGames.length).toFixed(1) }),
            )}
          </Text>
          {lastGames.map((game, index) => (
            <View key={game.id} style={[styles.game, index > 0 && styles.divider]}>
              <ResultMark result={game} />
              <View style={{ flex: 1 }}>
                <Text variant="row" style={{ fontSize: 14 }}>
                  {`${t('session.versus', { opponent: game.opponent })} ${game.scoreFor}–${game.scoreAgainst}`}
                </Text>
                <Text variant="caption" color="steel">
                  {club.dayMonth(club.dayOf(game.startsAt))}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text variant="row" style={{ fontFamily: 'Cairo_700Bold', fontSize: 14 }}>
                  {t('dashboard.pts', { count: game.points })}
                </Text>
                <Text variant="caption" color="steel">
                  {t('dashboard.ast', { count: game.assists })}
                </Text>
              </View>
            </View>
          ))}
        </Panel>
      ) : null}
      {attendance.months.length ? (
        <Panel style={{ gap: 14 }}>
          <Title
            title={t('dashboard.byMonth')}
            note={t('dashboard.attended', {
              attended: attendance.attended,
              total: attendance.total,
            })}
          />
          <Columns
            height={84}
            columns={attendance.months.map((month) => ({
              key: month.month,
              value: `${month.attended}/${month.total}`,
              label: club.month(month.month),
              size: month.total ? month.attended / month.total : 0,
            }))}
          />
        </Panel>
      ) : null}
    </>
  );
}

function Title({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={[styles.panelTitle, { flex: 1 }]} accessibilityRole="header">
        {title}
      </Text>
      {note ? (
        <Text variant="caption" color="steel">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

function PlayerCard({ player }: { player: Player }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const { attendance, averageRating, ratingChange } = player;
  const none = t('dashboard.none');
  return (
    <View style={styles.player}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar initials={initials(player.fullName)} size={52} tone="solid" />
        <View style={{ flex: 1 }}>
          <Text variant="sheetTitle" color="white">
            {player.fullName}
          </Text>
          <Text color="mist" style={{ fontSize: 13 }}>
            {dots(
              player.position,
              player.shirtNo === null ? null : `#${player.shirtNo}`,
              t('dashboard.since', {
                month: club.month(player.joinedOn),
                year: player.joinedOn.slice(0, 4),
              }),
            )}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
        <Ring percent={attendance.percent} />
        <View style={{ flex: 1, gap: 14 }}>
          <Stat value={`${attendance.attended}`} label={t('dashboard.sessions')} />
          <Stat
            value={averageRating === null ? none : `${averageRating}%`}
            label={t('dashboard.average')}
          />
          {ratingChange ? (
            <Stat
              value={t('dashboard.change', { value: signed(ratingChange.points) })}
              label={t('dashboard.ratingVersus', { month: club.month(ratingChange.since, 'long') })}
              highlight={ratingChange.points > 0}
            />
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <CardButton label={t('standings.title')} onPress={() => router.push('/standings')} />
        <CardButton
          label={t('dashboard.fullSchedule')}
          solid
          onPress={() => router.push('/schedule')}
        />
      </View>
    </View>
  );
}

function Stat({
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
      <Text variant="sheetTitle" color={highlight ? 'lime' : 'white'} style={{ fontSize: 19 }}>
        {value}
      </Text>
      <Text variant="caption" color="mist">
        {label}
      </Text>
    </View>
  );
}

function CardButton({
  label,
  onPress,
  solid = false,
}: {
  label: string;
  onPress: () => void;
  solid?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardButton,
        solid && { backgroundColor: colors.white },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text variant="row" color={solid ? 'navy' : 'white'}>
        {label}
      </Text>
    </Pressable>
  );
}

const RING = 112;
const STROKE = 10;

function Ring({ percent }: { percent: number | null }) {
  const { t } = useTranslation();
  const r = (RING - STROKE) / 2;
  const length = 2 * Math.PI * r;
  const circle = { cx: RING / 2, cy: RING / 2, r, strokeWidth: STROKE, fill: 'none' } as const;
  const value = percent === null ? t('dashboard.none') : `${percent}%`;
  return (
    <View
      accessible
      accessibilityLabel={`${t('dashboard.attendance')}: ${value}`}
      style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
        <Circle {...circle} stroke="rgba(255, 255, 255, 0.14)" />
        {percent ? (
          <Circle
            {...circle}
            stroke={colors.lime}
            strokeLinecap="round"
            strokeDasharray={`${(length * percent) / 100} ${length}`}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
          />
        ) : null}
      </Svg>
      <Text variant="title" color="white" style={{ lineHeight: 34 }}>
        {value}
      </Text>
      <Text variant="caption" color="mist" style={{ fontSize: 11 }}>
        {t('dashboard.attendance')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { gap: 20, padding: 20, borderRadius: radius.xl, backgroundColor: colors.navy },
  cardButton: {
    flex: 1,
    minHeight: touchTarget + 2,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  next: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  panelTitle: { fontFamily: 'Cairo_700Bold', fontSize: 18, lineHeight: 32 },
  skill: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  game: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline },
});
