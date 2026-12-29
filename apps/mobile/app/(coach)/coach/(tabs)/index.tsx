import type { CoachHome as Data } from '@sportex/shared';
import {
  Avatar,
  Button,
  ConfirmSheet,
  Icon,
  IconTile,
  Panel,
  Text,
  colors,
  radius,
  type IconName,
} from '@sportex/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../../../../src/auth/session';
import { versus } from '../../../../src/coach/match-text';
import { CoachTeams, NoTeam, useCoachTeam } from '../../../../src/coach/team';
import { useClubTime } from '../../../../src/lib/club-time';
import { queries } from '../../../../src/lib/queries';
import { dots, initials, ordinal } from '../../../../src/lib/text';
import { sessionTitle } from '../../../../src/member/sessions';
import { QueryView, Scroller } from '../../../../src/ui/Screen';
import { Section } from '../../../../src/ui/Section';

export default function CoachHome() {
  const { t } = useTranslation();
  const club = useClubTime();
  const insets = useSafeAreaInsets();
  const user = useSession((state) => state.user);
  const signOut = useSession((state) => state.signOut);
  const [leaving, setLeaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const home = useQuery({
    ...queries.coach.home(useCoachTeam()),
    placeholderData: keepPreviousData,
  });
  const name = home.data?.coach ?? user?.fullName ?? '';
  return (
    <Scroller onRefresh={home.refetch} top={insets.top + 4} bottom={32}>
      <View style={styles.header}>
        <Avatar initials={initials(name)} size={48} tone="blue" />
        <View style={{ flex: 1 }}>
          <Text variant="heading" accessibilityRole="header">
            {name}
          </Text>
          <Text variant="caption" color="steel" style={{ fontSize: 13 }}>
            {dots(t('coach.role'), home.data?.team?.name)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('auth.logOut')}
          onPress={() => setLeaving(true)}
          style={styles.logout}
        >
          <Icon name="logout" size={20} color={colors.navy} />
        </Pressable>
      </View>
      <QueryView query={home}>
        {(data) => (
          <>
            <Text color="steel">{club.dayLabel(data.today, 'long')}</Text>
            {data.team ? (
              <>
                <CoachTeams teams={data.teams} team={data.team} />
                <NextSession data={data} />
                <Actions />
                <Week data={data} />
                <Attention data={data} />
              </>
            ) : (
              <NoTeam />
            )}
          </>
        )}
      </QueryView>
      <ConfirmSheet
        visible={leaving}
        title={t('coach.home.logOutTitle')}
        message={t('coach.home.logOutText')}
        closeLabel={t('common.close')}
        keepLabel={t('coach.home.stay')}
        confirmLabel={t('auth.logOut')}
        loading={signingOut}
        onKeep={() => setLeaving(false)}
        onConfirm={() => {
          setSigningOut(true);
          void signOut();
        }}
      />
    </Scroller>
  );
}

function NextSession({ data }: { data: Data }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const session = data.nextSession;
  if (!session) {
    return (
      <View style={styles.card}>
        <Text variant="title" color="white">
          {t('coach.home.nothing')}
        </Text>
        <Text color="mist">{t('coach.home.nothingText')}</Text>
        <Button
          variant="white"
          size="bar"
          icon="plus"
          title={t('coach.add.title')}
          onPress={() => router.push('/coach/add-session')}
        />
      </View>
    );
  }
  const minutes = Math.ceil((Date.parse(session.startsAt) - Date.parse(data.now)) / 60_000);
  const day = club.dayOf(session.startsAt);
  const when =
    minutes <= 0
      ? t('coach.home.now')
      : day !== data.today
        ? club.dayLabel(day)
        : minutes < 60
          ? t('coach.home.inMinutes', { count: minutes })
          : t('coach.home.inHours', { count: Math.floor(minutes / 60) });
  const held = data.onHold.length;
  const stats = [
    { label: t('coach.home.players'), value: data.players, color: 'white' },
    { label: t('coach.home.cleared'), value: data.players - held, color: 'lime' },
    { label: t('coach.home.hold'), value: held, color: 'redTint' },
  ] as const;
  return (
    <View style={styles.card}>
      <View style={styles.chip}>
        <Text variant="chip">{dots(t('coach.home.next'), when)}</Text>
      </View>
      <Text variant="heading" color="white">
        {sessionTitle(session, t)}
      </Text>
      <Text color="mist" style={{ fontSize: 13 }}>
        {dots(club.range(session), session.location)}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {stats.map(({ label, value, color }) => (
          <View
            key={label}
            accessible
            accessibilityLabel={`${label}: ${value}`}
            style={styles.stat}
          >
            <Text variant="sheetTitle" color={color}>
              {value}
            </Text>
            <Text variant="caption" color="mist">
              {label}
            </Text>
          </View>
        ))}
      </View>
      {day === data.today ? (
        <Button
          variant="white"
          size="bar"
          icon="clipboard"
          title={t('coach.home.take')}
          onPress={() =>
            router.push({ pathname: '/coach/attendance', params: { session: session.id } })
          }
        />
      ) : (
        <Button
          variant="white"
          size="bar"
          icon="calendar"
          title={t('coach.home.fullPlan')}
          onPress={() => router.navigate('/coach/plan')}
        />
      )}
    </View>
  );
}

const actions: {
  label: 'plan' | 'attendance' | 'myPlayers' | 'results';
  icon: IconName;
  href: Href;
  bg: string;
  color: string;
}[] = [
  { label: 'plan', icon: 'calendar', href: '/coach/plan', bg: colors.tint, color: colors.ink },
  {
    label: 'attendance',
    icon: 'clipboard',
    href: '/coach/attendance',
    bg: colors.limeTint,
    color: colors.limeDark,
  },
  {
    label: 'myPlayers',
    icon: 'users',
    href: '/coach/players',
    bg: colors.amberTint,
    color: colors.amber,
  },
  {
    label: 'results',
    icon: 'trophy',
    href: '/coach/results',
    bg: colors.greyTint,
    color: colors.navy,
  },
];

function Actions() {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row' }}>
      {actions.map(({ label, icon, href, bg, color }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={t(`coach.home.${label}`)}
          onPress={() => router.navigate(href)}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
        >
          <View style={[styles.actionTile, { backgroundColor: bg }]}>
            <Icon name={icon} size={24} color={color} />
          </View>
          <Text variant="caption" style={{ textAlign: 'center' }}>
            {t(`coach.home.${label}`)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Week({ data: { attendancePercent, nextMatch, league } }: { data: Data }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const rows = [
    {
      label: t('coach.home.rate'),
      value: attendancePercent === null ? t('coach.home.noRate') : `${attendancePercent}%`,
      good: attendancePercent !== null && attendancePercent >= 75,
    },
    {
      label: t('coach.home.nextMatch'),
      value: nextMatch
        ? dots(club.dayLabel(club.dayOf(nextMatch.startsAt)), versus(nextMatch, t))
        : t('coach.home.noMatch'),
    },
    league && {
      label: t('coach.home.position'),
      value: dots(
        t('coach.home.place', { place: ordinal(league.position, t), count: league.of }),
        t('standings.pts', { count: league.points }),
      ),
    },
  ].filter((row) => !!row);
  return (
    <Section
      title={t('coach.home.week')}
      size="heading"
      action={{
        label: t('coach.home.fullPlan'),
        onPress: () => router.navigate('/coach/plan'),
      }}
    >
      <Panel style={{ paddingVertical: 4, paddingHorizontal: 18 }}>
        {rows.map(({ label, value, good }, index) => (
          <View key={label} accessible style={[styles.fact, index > 0 && styles.line]}>
            <Text color="steel" style={{ flex: 1, fontSize: 13 }}>
              {label}
            </Text>
            <Text
              variant="row"
              color={good ? 'limeDark' : 'navy'}
              style={{ fontSize: 14, flexShrink: 1, textAlign: 'right' }}
            >
              {value}
            </Text>
          </View>
        ))}
      </Panel>
    </Section>
  );
}

/** A weekday alone is only clear for a match that is less than a week away. */
const WEEK = 7 * 24 * 3_600_000;

function Attention({ data: { now, onHold, toRecord } }: { data: Data }) {
  const { t } = useTranslation();
  const club = useClubTime();
  if (!onHold.length && !toRecord) return null;
  const rows = [
    ...onHold.map((player) => ({
      key: player.playerId,
      icon: <IconTile name="alert" tone="red" />,
      title: t('coach.home.onHold', { name: player.name }),
      details: dots(
        t('coach.home.since', { date: club.dayMonth(club.dayOf(player.since)) }),
        t('coach.home.onHoldText'),
      ),
      open: () =>
        router.push({
          pathname: '/coach/players/[playerId]',
          params: { playerId: player.playerId },
        }),
    })),
    ...(toRecord
      ? [
          {
            key: toRecord.id,
            icon: <IconTile name="trophy" tone="blue" />,
            title:
              Math.abs(Date.parse(toRecord.startsAt) - Date.parse(now)) < WEEK
                ? t('coach.home.record', {
                    day: club.weekday(club.dayOf(toRecord.startsAt), 'long'),
                  })
                : t('coach.home.recordOther', {
                    date: club.dayMonth(club.dayOf(toRecord.startsAt)),
                  }),
            details: dots(
              toRecord.opponent,
              `${club.dayLabel(club.dayOf(toRecord.startsAt))}, ${club.time(toRecord.startsAt)}`,
            ),
            open: () =>
              router.push({
                pathname: '/coach/matches/[matchId]',
                params: { matchId: toRecord.id },
              }),
          },
        ]
      : []),
  ];
  return (
    <Section title={t('coach.home.attention')} size="heading">
      <Panel style={{ paddingVertical: 6, paddingHorizontal: 18 }}>
        {rows.map(({ key, icon, title, details, open }, index) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${details}`}
            onPress={open}
            style={({ pressed }) => [
              styles.attention,
              index > 0 && styles.line,
              pressed && { opacity: 0.6 },
            ]}
          >
            {icon}
            <View style={{ flex: 1 }}>
              <Text variant="row" style={{ fontSize: 14 }}>
                {title}
              </Text>
              <Text variant="caption" color="steel">
                {details}
              </Text>
            </View>
            <Icon name="chevron" size={18} />
          </Pressable>
        ))}
      </Panel>
    </Section>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logout: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  card: { gap: 12, padding: 20, borderRadius: radius.xl, backgroundColor: colors.navy },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.lime,
  },
  stat: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  action: { flex: 1, alignItems: 'center', gap: 8 },
  actionTile: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.hairline },
  attention: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
